import os
from dataclasses import dataclass
from functools import lru_cache
from typing import Annotated, Any
from uuid import UUID

import httpx
from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from postgrest.exceptions import APIError
from pydantic import BaseModel, ConfigDict, Field
from supabase import Client, create_client
from supabase_auth.errors import AuthApiError


bearer_scheme = HTTPBearer(auto_error=False)


def _cors_origins() -> list[str]:
    configured_origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:8081,http://127.0.0.1:8081,http://localhost:19006",
    )
    return [origin.strip() for origin in configured_origins.split(",") if origin.strip()]


@lru_cache(maxsize=1)
def _create_supabase_client(url: str, key: str) -> Client:
    return create_client(url, key)


def _supabase_credentials() -> tuple[str, str]:
    url = os.getenv("SUPABASE_URL") or os.getenv("EXPO_PUBLIC_SUPABASE_URL")
    key = os.getenv("SUPABASE_ANON_KEY") or os.getenv("EXPO_PUBLIC_SUPABASE_ANON_KEY")
    if not url or not key:
        raise HTTPException(
            status_code=503,
            detail="Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
        )
    return url, key


def get_supabase_client() -> Client:
    url, key = _supabase_credentials()
    return _create_supabase_client(url, key)


@dataclass(frozen=True)
class AuthenticatedContext:
    user_id: str
    client: Client


def _create_authenticated_client(url: str, key: str, token: str) -> Client:
    client = create_client(url, key)
    client.postgrest.auth(token)
    return client


def get_authenticated_context(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
    auth_client: Annotated[Client, Depends(get_supabase_client)],
) -> AuthenticatedContext:
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A valid bearer token is required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials
    try:
        response = auth_client.auth.get_user(token)
    except AuthApiError as error:
        if error.status in {400, 401, 403}:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="The bearer token is invalid or expired.",
                headers={"WWW-Authenticate": "Bearer"},
            ) from error
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not verify the bearer token.",
        ) from error
    except httpx.RequestError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not reach Supabase to verify the bearer token.",
        ) from error

    user = response.user if response is not None else None
    if user is None or not user.id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The bearer token is invalid or expired.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    url, key = _supabase_credentials()
    return AuthenticatedContext(
        user_id=user.id,
        client=_create_authenticated_client(url, key, token),
    )


def _execute(query: Any) -> Any:
    try:
        return query.execute()
    except APIError as error:
        if error.code == "23505":
            raise HTTPException(status_code=409, detail="This record already exists.") from error
        if error.code == "23503":
            raise HTTPException(status_code=404, detail="A referenced record was not found.") from error
        if error.code == "42501":
            raise HTTPException(status_code=403, detail="You are not allowed to perform this action.") from error
        if error.code in {"23502", "23514", "22P02"}:
            raise HTTPException(status_code=422, detail="The submitted data is invalid.") from error
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Supabase rejected the database request.",
        ) from error
    except httpx.RequestError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not reach Supabase.",
        ) from error


class FavoriteCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    service_id: UUID


class CustomNumberCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=120)
    category: str = Field(min_length=1, max_length=80)
    area: str = Field(min_length=1, max_length=100)
    phone_number: str = Field(pattern=r"^[0-9]{10}$")


def _custom_number_response(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["label"],
        "category": row["category"],
        "area": row["city"],
        "phone_number": row["phone_number"],
        "notes": row.get("notes"),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _normalise_filter(name: str, value: str | None) -> str | None:
    if value is None:
        return None
    value = value.strip()
    if not value:
        raise HTTPException(status_code=422, detail=f"{name} must not be blank.")
    return value


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


app = FastAPI(title="Local Scope API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/services", tags=["services"])
def list_services(
    category: str | None = Query(default=None, min_length=1, max_length=80),
    area: str | None = Query(default=None, min_length=1, max_length=100),
    q: str | None = Query(default=None, min_length=1, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    client: Client = Depends(get_supabase_client),
) -> dict[str, Any]:
    category = _normalise_filter("category", category)
    area = _normalise_filter("area", area)
    q = _normalise_filter("q", q)

    query = (
        client.table("services")
        .select("*", count="exact")
        .eq("is_active", True)
    )
    if category:
        query = query.ilike("category", _escape_like(category))
    if area:
        query = query.ilike("city", _escape_like(area))
    if q:
        query = query.ilike("name", f"%{_escape_like(q)}%")

    offset = (page - 1) * page_size
    response = (
        query.order("name")
        .order("id")
        .range(offset, offset + page_size - 1)
        .execute()
    )
    if response.count is None:
        raise HTTPException(status_code=502, detail="Supabase did not return a result count.")

    return {
        "items": response.data,
        "page": page,
        "page_size": page_size,
        "total": response.count,
    }


@app.get("/services/{service_id}", tags=["services"])
def get_service(
    service_id: UUID,
    client: Client = Depends(get_supabase_client),
) -> dict[str, Any]:
    response = (
        client.table("services")
        .select("*")
        .eq("id", str(service_id))
        .eq("is_active", True)
        .limit(1)
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=404, detail="Service not found.")
    return response.data[0]


@app.get("/favorites", tags=["favorites"])
def list_favorites(
    context: Annotated[AuthenticatedContext, Depends(get_authenticated_context)],
) -> dict[str, Any]:
    response = _execute(
        context.client.table("favorites")
        .select("service_id, created_at")
        .eq("user_id", context.user_id)
        .order("created_at", desc=True)
    )
    return {"items": response.data}


@app.post("/favorites", tags=["favorites"], status_code=status.HTTP_201_CREATED)
def add_favorite(
    favorite: FavoriteCreate,
    context: Annotated[AuthenticatedContext, Depends(get_authenticated_context)],
) -> dict[str, Any]:
    service_response = _execute(
        context.client.table("services")
        .select("id")
        .eq("id", str(favorite.service_id))
        .eq("is_active", True)
        .limit(1)
    )
    if not service_response.data:
        raise HTTPException(status_code=404, detail="Active service not found.")

    existing = _execute(
        context.client.table("favorites")
        .select("service_id")
        .eq("user_id", context.user_id)
        .eq("service_id", str(favorite.service_id))
        .limit(1)
    )
    if existing.data:
        raise HTTPException(status_code=409, detail="This service is already a favorite.")

    response = _execute(
        context.client.table("favorites")
        .insert({"user_id": context.user_id, "service_id": str(favorite.service_id)})
        .select("service_id, created_at")
    )
    return {"item": response.data[0]}


@app.delete("/favorites/{service_id}", tags=["favorites"])
def remove_favorite(
    service_id: UUID,
    context: Annotated[AuthenticatedContext, Depends(get_authenticated_context)],
) -> dict[str, Any]:
    response = _execute(
        context.client.table("favorites")
        .delete()
        .eq("user_id", context.user_id)
        .eq("service_id", str(service_id))
        .select("service_id")
    )
    if not response.data:
        raise HTTPException(status_code=404, detail="Favorite not found.")
    return {"deleted": True, "service_id": str(service_id)}


@app.get("/custom-numbers", tags=["custom numbers"])
def list_custom_numbers(
    context: Annotated[AuthenticatedContext, Depends(get_authenticated_context)],
) -> dict[str, Any]:
    response = _execute(
        context.client.table("custom_numbers")
        .select("*")
        .eq("user_id", context.user_id)
        .order("created_at", desc=True)
    )
    return {"items": [_custom_number_response(row) for row in response.data]}


@app.post("/custom-numbers", tags=["custom numbers"], status_code=status.HTTP_201_CREATED)
def add_custom_number(
    number: CustomNumberCreate,
    context: Annotated[AuthenticatedContext, Depends(get_authenticated_context)],
) -> dict[str, Any]:
    response = _execute(
        context.client.table("custom_numbers")
        .insert(
            {
                "user_id": context.user_id,
                "label": number.name,
                "category": number.category,
                "city": number.area,
                "phone_number": number.phone_number,
            }
        )
        .select("*")
    )
    return {"item": _custom_number_response(response.data[0])}


@app.delete("/custom-numbers/{custom_number_id}", tags=["custom numbers"])
def remove_custom_number(
    custom_number_id: UUID,
    context: Annotated[AuthenticatedContext, Depends(get_authenticated_context)],
) -> dict[str, Any]:
    response = _execute(
        context.client.table("custom_numbers")
        .delete()
        .eq("id", str(custom_number_id))
        .eq("user_id", context.user_id)
        .select("id")
    )
    if not response.data:
        raise HTTPException(status_code=404, detail="Custom number not found.")
    return {"deleted": True, "id": str(custom_number_id)}
