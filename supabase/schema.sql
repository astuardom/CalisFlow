-- CalisFlow — Esquema de sincronización en la nube para Supabase
-- Ejecuta este script en Supabase -> SQL Editor -> New query

create table if not exists public.calisflow_user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  schema_version integer not null default 4,
  state jsonb not null,
  client_updated_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índice para consultas por actualización reciente
create index if not exists idx_calisflow_user_state_updated_at
  on public.calisflow_user_state (updated_at desc);

-- Trigger automático para mantener updated_at al día
create or replace function public.set_calisflow_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_calisflow_user_state_updated_at on public.calisflow_user_state;
create trigger trg_calisflow_user_state_updated_at
  before update on public.calisflow_user_state
  for each row
  execute function public.set_calisflow_updated_at();

-- Seguridad estricta: cada usuario solo accede a su propia fila
alter table public.calisflow_user_state enable row level security;

drop policy if exists "Users can read own CalisFlow state" on public.calisflow_user_state;
create policy "Users can read own CalisFlow state"
  on public.calisflow_user_state
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own CalisFlow state" on public.calisflow_user_state;
create policy "Users can insert own CalisFlow state"
  on public.calisflow_user_state
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own CalisFlow state" on public.calisflow_user_state;
create policy "Users can update own CalisFlow state"
  on public.calisflow_user_state
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
