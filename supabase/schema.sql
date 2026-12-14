-- CalisFlow — Esquema endurecido de sincronización en la nube para Supabase
-- Ejecuta este script en Supabase -> SQL Editor -> New query (idempotente)

create table if not exists public.calisflow_user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  schema_version integer not null default 4,
  state jsonb not null,
  client_updated_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Constraints de integridad y tope de tamaño (128 KB) para evitar abuso de cuota JSONB
alter table public.calisflow_user_state
  drop constraint if exists chk_calisflow_schema_version,
  drop constraint if exists chk_calisflow_state_object,
  drop constraint if exists chk_calisflow_state_size;

alter table public.calisflow_user_state
  add constraint chk_calisflow_schema_version check (schema_version between 1 and 10),
  add constraint chk_calisflow_state_object check (jsonb_typeof(state) = 'object'),
  add constraint chk_calisflow_state_size check (octet_length(state::text) <= 131072);

create index if not exists idx_calisflow_user_state_updated_at
  on public.calisflow_user_state (updated_at desc);

-- Trigger con search_path vacío para prevenir search_path hijacking
create or replace function public.set_calisflow_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.set_calisflow_updated_at() from public, anon;

drop trigger if exists trg_calisflow_user_state_updated_at on public.calisflow_user_state;
create trigger trg_calisflow_user_state_updated_at
  before update on public.calisflow_user_state
  for each row
  execute function public.set_calisflow_updated_at();

-- Principio de mínimo privilegio + Row Level Security estricta
revoke all on table public.calisflow_user_state from public, anon;
grant select, insert, update, delete on table public.calisflow_user_state to authenticated;

alter table public.calisflow_user_state enable row level security;

drop policy if exists "Users can read own CalisFlow state" on public.calisflow_user_state;
create policy "Users can read own CalisFlow state"
  on public.calisflow_user_state
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own CalisFlow state" on public.calisflow_user_state;
create policy "Users can insert own CalisFlow state"
  on public.calisflow_user_state
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own CalisFlow state" on public.calisflow_user_state;
create policy "Users can update own CalisFlow state"
  on public.calisflow_user_state
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own CalisFlow state" on public.calisflow_user_state;
create policy "Users can delete own CalisFlow state"
  on public.calisflow_user_state
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
