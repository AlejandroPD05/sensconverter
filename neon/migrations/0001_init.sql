-- SensConverter — esquema en Neon (Lakebase Postgres + Managed Better Auth).
-- Sustituye a las migraciones de Supabase 0001–0004. Idempotente.
--
-- Diferencias con Supabase:
-- - Los usuarios viven en neon_auth."user" (uuid). auth.uid() lo da
--   pg_session_jwt a partir del JWT de Neon Auth que llega por la Data API.
-- - El rol sin sesión se llama "anonymous" (en Supabase, "anon").
-- - neon_auth."user" no admite triggers del propietario de la base, así que
--   la fila de public.profiles se crea al primer uso (upsert desde la app).

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references neon_auth."user" (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 60),
  default_dpi numeric(8, 2) check (default_dpi is null or (default_dpi >= 1 and default_dpi <= 32000)),
  global_cm360 numeric(7, 3) check (global_cm360 is null or (global_cm360 >= 1 and global_cm360 <= 200)),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.sensitivity_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user" (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  game_id text not null check (char_length(game_id) between 1 and 60),
  dpi numeric(8, 2) not null check (dpi >= 1 and dpi <= 32000),
  sensitivity numeric(12, 6) not null check (sensitivity > 0),
  fov numeric(5, 2) check (fov is null or (fov > 0 and fov < 180)),
  method text not null check (method in ('cm360', 'fov-aware', 'monitor-distance', 'game-specific')),
  cm360 numeric(9, 4) check (cm360 is null or cm360 > 0),
  notes text check (notes is null or char_length(notes) <= 500),
  is_favorite boolean not null default false,
  is_preferred boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists sensitivity_profiles_user_id_idx
  on public.sensitivity_profiles (user_id);

create index if not exists sensitivity_profiles_user_game_idx
  on public.sensitivity_profiles (user_id, game_id);

create index if not exists sensitivity_profiles_favorite_idx
  on public.sensitivity_profiles (user_id, is_favorite);

create unique index if not exists sensitivity_profiles_preferred_per_game_idx
  on public.sensitivity_profiles (user_id, game_id)
  where is_preferred;

-- updated_at

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists sensitivity_profiles_set_updated_at on public.sensitivity_profiles;
create trigger sensitivity_profiles_set_updated_at
  before update on public.sensitivity_profiles
  for each row execute function public.set_updated_at();

-- Tope de 200 perfiles por cuenta: la Data API deja insertar directamente,
-- así que el límite vive en la base y no en la server action.

create or replace function public.enforce_profile_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  total integer;
begin
  select count(*) into total
  from public.sensitivity_profiles
  where user_id = new.user_id;

  if total >= 200 then
    raise exception 'profile limit reached' using errcode = 'P0001',
      hint = 'Cada cuenta puede guardar hasta 200 perfiles.';
  end if;

  return new;
end;
$$;

drop trigger if exists sensitivity_profiles_limit on public.sensitivity_profiles;
create trigger sensitivity_profiles_limit
  before insert on public.sensitivity_profiles
  for each row execute function public.enforce_profile_limit();

-- RLS: cada usuario solo ve y toca lo suyo.

alter table public.profiles enable row level security;
alter table public.sensitivity_profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated using (auth.uid() = id);

drop policy if exists "sensitivity_profiles_select_own" on public.sensitivity_profiles;
create policy "sensitivity_profiles_select_own" on public.sensitivity_profiles
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "sensitivity_profiles_insert_own" on public.sensitivity_profiles;
create policy "sensitivity_profiles_insert_own" on public.sensitivity_profiles
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "sensitivity_profiles_update_own" on public.sensitivity_profiles;
create policy "sensitivity_profiles_update_own" on public.sensitivity_profiles
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "sensitivity_profiles_delete_own" on public.sensitivity_profiles;
create policy "sensitivity_profiles_delete_own" on public.sensitivity_profiles
  for delete to authenticated using (auth.uid() = user_id);

-- Borrar la propia cuenta. Corre como el propietario (neondb_owner, que puede
-- borrar en neon_auth."user") y solo borra auth.uid(): sesiones, cuentas,
-- perfil y perfiles guardados caen en cascada.

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  delete from neon_auth."user" where id = uid;
end;
$$;

-- Permisos: nada para el rol sin sesión; lo justo para el autenticado.

revoke all on public.profiles from anonymous;
revoke all on public.sensitivity_profiles from anonymous;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.sensitivity_profiles to authenticated;

revoke all on function public.set_updated_at() from public, anonymous, authenticated;
revoke all on function public.enforce_profile_limit() from public, anonymous, authenticated;
revoke all on function public.delete_own_account() from public, anonymous;
grant execute on function public.delete_own_account() to authenticated;
