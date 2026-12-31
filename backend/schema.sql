create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  area text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists area text;

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  category text not null check (length(trim(category)) > 0),
  description text,
  phone_number text not null check (length(trim(phone_number)) > 0),
  city text,
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.services
  add column if not exists city text;

create table if not exists public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, service_id)
);

create table if not exists public.custom_numbers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text not null check (length(trim(label)) > 0),
  category text not null default 'Other' check (length(trim(category)) > 0),
  phone_number text not null check (length(trim(phone_number)) > 0),
  city text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.custom_numbers
  add column if not exists category text not null default 'Other';

alter table public.custom_numbers
  add column if not exists city text;

create table if not exists public.call_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  custom_number_id uuid references public.custom_numbers (id) on delete set null,
  phone_number text not null check (length(trim(phone_number)) > 0),
  outcome text not null default 'initiated'
    check (outcome in ('initiated', 'connected', 'no_answer', 'failed')),
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  called_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (service_id is null or custom_number_id is null)
);

create index if not exists services_category_active_idx
  on public.services (category, name)
  where is_active;

create index if not exists services_city_category_active_idx
  on public.services (city, category, name)
  where is_active;

create index if not exists favorites_service_id_idx
  on public.favorites (service_id);

create index if not exists custom_numbers_user_id_idx
  on public.custom_numbers (user_id);

create index if not exists call_logs_user_called_at_idx
  on public.call_logs (user_id, called_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists services_set_updated_at on public.services;
create trigger services_set_updated_at
before update on public.services
for each row execute function public.set_updated_at();

drop trigger if exists custom_numbers_set_updated_at on public.custom_numbers;
create trigger custom_numbers_set_updated_at
before update on public.custom_numbers
for each row execute function public.set_updated_at();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', '')
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

insert into public.profiles (id, full_name)
select
  id,
  coalesce(
    nullif(raw_user_meta_data ->> 'full_name', ''),
    nullif(raw_user_meta_data ->> 'name', '')
  )
from auth.users
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.favorites enable row level security;
alter table public.custom_numbers enable row level security;
alter table public.call_logs enable row level security;

drop policy if exists "Profiles are readable by owner" on public.profiles;
create policy "Profiles are readable by owner"
on public.profiles for select to authenticated
using (id = (select auth.uid()));

drop policy if exists "Profiles are editable by owner" on public.profiles;
create policy "Profiles are editable by owner"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

drop policy if exists "Services are publicly readable" on public.services;
create policy "Services are publicly readable"
on public.services for select to anon, authenticated
using (true);

drop policy if exists "Users can read their favorites" on public.favorites;
create policy "Users can read their favorites"
on public.favorites for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can add their own favorites" on public.favorites;
create policy "Users can add their own favorites"
on public.favorites for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users can remove their own favorites" on public.favorites;
create policy "Users can remove their own favorites"
on public.favorites for delete to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can manage their custom numbers" on public.custom_numbers;
create policy "Users can manage their custom numbers"
on public.custom_numbers for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can read their call logs" on public.call_logs;
create policy "Users can read their call logs"
on public.call_logs for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can add their own call logs" on public.call_logs;
create policy "Users can add their own call logs"
on public.call_logs for insert to authenticated
with check (
  user_id = (select auth.uid())
  and (
    custom_number_id is null
    or exists (
      select 1
      from public.custom_numbers
      where custom_numbers.id = call_logs.custom_number_id
        and custom_numbers.user_id = (select auth.uid())
    )
  )
);

drop policy if exists "Users can update their own call logs" on public.call_logs;
create policy "Users can update their own call logs"
on public.call_logs for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and (
    custom_number_id is null
    or exists (
      select 1
      from public.custom_numbers
      where custom_numbers.id = call_logs.custom_number_id
        and custom_numbers.user_id = (select auth.uid())
    )
  )
);

drop policy if exists "Users can delete their own call logs" on public.call_logs;
create policy "Users can delete their own call logs"
on public.call_logs for delete to authenticated
using (user_id = (select auth.uid()));

revoke all on public.profiles, public.services, public.favorites,
  public.custom_numbers, public.call_logs from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, area, avatar_url) on public.profiles to authenticated;
grant select on public.services to anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, update, delete on public.custom_numbers to authenticated;
grant select, insert, update, delete on public.call_logs to authenticated;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;
