from __future__ import annotations

import unittest
from datetime import datetime, timezone
from types import SimpleNamespace
from typing import Any
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient
from supabase_auth.errors import AuthApiError

import main


USER_ID = "11111111-1111-4111-8111-111111111111"
OTHER_USER_ID = "22222222-2222-4222-8222-222222222222"
SERVICE_ID = "33333333-3333-4333-8333-333333333333"
OTHER_SERVICE_ID = "44444444-4444-4444-8444-444444444444"
OTHER_CUSTOM_ID = "55555555-5555-4555-8555-555555555555"


class FakeAuth:
    def get_user(self, token: str) -> SimpleNamespace:
        if token != "valid-token":
            raise AuthApiError("Invalid token", 401, None)
        return SimpleNamespace(user=SimpleNamespace(id=USER_ID))


class FakeQuery:
    def __init__(self, store: dict[str, list[dict[str, Any]]], table: str) -> None:
        self.store = store
        self.table_name = table
        self.operation = "select"
        self.filters: list[tuple[str, Any]] = []
        self.columns = "*"
        self.payload: dict[str, Any] | None = None
        self.ordering: tuple[str, bool] | None = None
        self.maximum: int | None = None

    def select(self, columns: str = "*", **_: Any) -> FakeQuery:
        self.columns = columns
        return self

    def insert(self, payload: dict[str, Any]) -> FakeQuery:
        self.operation = "insert"
        self.payload = payload
        return self

    def delete(self) -> FakeQuery:
        self.operation = "delete"
        return self

    def eq(self, column: str, value: Any) -> FakeQuery:
        self.filters.append((column, value))
        return self

    def order(self, column: str, desc: bool = False) -> FakeQuery:
        self.ordering = (column, desc)
        return self

    def limit(self, maximum: int) -> FakeQuery:
        self.maximum = maximum
        return self

    def execute(self) -> SimpleNamespace:
        rows = self.store[self.table_name]
        matches = [
            row for row in rows
            if all(row.get(column) == value for column, value in self.filters)
        ]

        if self.operation == "insert":
            assert self.payload is not None
            now = datetime.now(timezone.utc).isoformat()
            row = {
                **self.payload,
                "id": str(uuid4()),
                "created_at": now,
                "updated_at": now,
                "notes": None,
            }
            rows.append(row)
            matches = [row]
        elif self.operation == "delete":
            self.store[self.table_name] = [row for row in rows if row not in matches]

        if self.ordering:
            column, desc = self.ordering
            matches.sort(key=lambda row: row.get(column, ""), reverse=desc)
        if self.maximum is not None:
            matches = matches[:self.maximum]

        if self.columns != "*":
            selected = {column.strip() for column in self.columns.split(",")}
            matches = [
                {key: value for key, value in row.items() if key in selected}
                for row in matches
            ]
        return SimpleNamespace(data=matches)


class FakeDatabaseClient:
    def __init__(self) -> None:
        self.postgrest = SimpleNamespace(auth=self._set_token)
        self.token: str | None = None
        self.store = {
            "services": [
                {"id": SERVICE_ID, "is_active": True},
                {"id": OTHER_SERVICE_ID, "is_active": True},
            ],
            "favorites": [
                {
                    "user_id": OTHER_USER_ID,
                    "service_id": OTHER_SERVICE_ID,
                    "created_at": "2026-01-01T00:00:00+00:00",
                }
            ],
            "custom_numbers": [
                {
                    "id": OTHER_CUSTOM_ID,
                    "user_id": OTHER_USER_ID,
                    "label": "Private contact",
                    "category": "Clinic",
                    "city": "Chennai",
                    "phone_number": "9876543210",
                    "notes": None,
                    "created_at": "2026-01-01T00:00:00+00:00",
                    "updated_at": "2026-01-01T00:00:00+00:00",
                }
            ],
        }

    def _set_token(self, token: str) -> None:
        self.token = token

    def table(self, name: str) -> FakeQuery:
        return FakeQuery(self.store, name)


class FavoriteAndCustomNumberRoutesTests(unittest.TestCase):
    def setUp(self) -> None:
        self.auth_client = SimpleNamespace(auth=FakeAuth())
        self.data_client = FakeDatabaseClient()
        old_overrides = main.app.dependency_overrides.copy()
        main.app.dependency_overrides[main.get_supabase_client] = lambda: self.auth_client
        self.addCleanup(self._restore_overrides, old_overrides)
        self.credentials_patch = patch.object(
            main,
            "_supabase_credentials",
            return_value=("https://example.supabase.co", "anon-key"),
        )
        self.client_factory_patch = patch.object(
            main,
            "_create_authenticated_client",
            side_effect=lambda _url, _key, token: self._authenticated_client(token),
        )
        self.credentials_patch.start()
        self.client_factory_patch.start()
        self.addCleanup(self.credentials_patch.stop)
        self.addCleanup(self.client_factory_patch.stop)
        self.client = TestClient(main.app)

    @staticmethod
    def _restore_overrides(overrides: dict[Any, Any]) -> None:
        main.app.dependency_overrides.clear()
        main.app.dependency_overrides.update(overrides)

    def _authenticated_client(self, token: str) -> FakeDatabaseClient:
        self.data_client.postgrest.auth(token)
        return self.data_client

    def tearDown(self) -> None:
        self.client.close()

    def test_jwt_is_required_and_checked(self) -> None:
        no_token = self.client.get("/favorites")
        self.assertEqual(no_token.status_code, 401)

        invalid_token = self.client.get(
            "/favorites",
            headers={"Authorization": "Bearer invalid-token"},
        )
        self.assertEqual(invalid_token.status_code, 401)

        valid_token = self.client.get(
            "/favorites",
            headers={"Authorization": "Bearer valid-token"},
        )
        self.assertEqual(valid_token.status_code, 200)
        self.assertEqual(valid_token.json(), {"items": []})
        self.assertEqual(self.data_client.token, "valid-token")

    def test_favorite_create_list_and_delete_are_user_scoped(self) -> None:
        headers = {"Authorization": "Bearer valid-token"}
        response = self.client.post(
            "/favorites",
            headers=headers,
            json={"service_id": SERVICE_ID},
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["item"]["service_id"], SERVICE_ID)

        favorites = self.client.get("/favorites", headers=headers)
        self.assertEqual(favorites.status_code, 200)
        self.assertEqual(
            [item["service_id"] for item in favorites.json()["items"]],
            [SERVICE_ID],
        )

        duplicate = self.client.post(
            "/favorites",
            headers=headers,
            json={"service_id": SERVICE_ID},
        )
        self.assertEqual(duplicate.status_code, 409)

        deleted = self.client.delete(f"/favorites/{SERVICE_ID}", headers=headers)
        self.assertEqual(deleted.status_code, 200)
        not_found = self.client.delete(f"/favorites/{SERVICE_ID}", headers=headers)
        self.assertEqual(not_found.status_code, 404)
        self.assertEqual(
            self.client.get("/favorites", headers=headers).json(),
            {"items": []},
        )

    def test_custom_number_create_list_validation_and_delete(self) -> None:
        headers = {"Authorization": "Bearer valid-token"}
        payload = {
            "name": "Neighborhood clinic",
            "category": "Clinic",
            "area": "Cuddalore",
            "phone_number": "9876543210",
        }
        created = self.client.post("/custom-numbers", headers=headers, json=payload)
        self.assertEqual(created.status_code, 201)
        saved = created.json()["item"]
        self.assertEqual(saved["name"], payload["name"])
        self.assertEqual(saved["area"], payload["area"])
        self.assertEqual(
            self.data_client.store["custom_numbers"][-1]["user_id"],
            USER_ID,
        )

        listed = self.client.get("/custom-numbers", headers=headers)
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(
            [item["id"] for item in listed.json()["items"]],
            [saved["id"]],
        )

        invalid_phone = self.client.post(
            "/custom-numbers",
            headers=headers,
            json={**payload, "phone_number": "12345"},
        )
        self.assertEqual(invalid_phone.status_code, 422)

        spoofed_user = self.client.post(
            "/custom-numbers",
            headers=headers,
            json={**payload, "user_id": OTHER_USER_ID},
        )
        self.assertEqual(spoofed_user.status_code, 422)

        deleted = self.client.delete(
            f"/custom-numbers/{saved['id']}",
            headers=headers,
        )
        self.assertEqual(deleted.status_code, 200)
        other_user_delete = self.client.delete(
            f"/custom-numbers/{OTHER_CUSTOM_ID}",
            headers=headers,
        )
        self.assertEqual(other_user_delete.status_code, 404)


if __name__ == "__main__":
    unittest.main()
