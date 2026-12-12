-- SHOW OS · per-user equipment inventory
-- Apply only after reviewing the target Supabase project and confirming backups.
begin;

create table if not exists public.equipment_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  domain text not null check (domain in ('sound','lighting','video','led','network','show-control','rigging','power','intercom','infrastructure','other')),
  manufacturer text,
  model text not null check (char_length(btrim(model)) between 1 and 160),
  serial_number text,
  firmware_version text,
  location text,
  notes text,
  status text not null default 'inventariado',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists equipment_assets_user_created_idx
  on public.equipment_assets (user_id, created_at desc);
create index if not exists equipment_assets_user_domain_idx
  on public.equipment_assets (user_id, domain);

alter table public.equipment_assets enable row level security;

drop policy if exists equipment_assets_select_own on public.equipment_assets;
create policy equipment_assets_select_own on public.equipment_assets
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists equipment_assets_insert_own on public.equipment_assets;
create policy equipment_assets_insert_own on public.equipment_assets
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists equipment_assets_update_own on public.equipment_assets;
create policy equipment_assets_update_own on public.equipment_assets
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists equipment_assets_delete_own on public.equipment_assets;
create policy equipment_assets_delete_own on public.equipment_assets
  for delete to authenticated using (auth.uid() = user_id);

revoke all on table public.equipment_assets from anon;
grant select, insert, update, delete on table public.equipment_assets to authenticated;

create or replace function public.equipment_assets_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists equipment_assets_touch_updated_at on public.equipment_assets;
create trigger equipment_assets_touch_updated_at
  before update on public.equipment_assets
  for each row execute function public.equipment_assets_touch_updated_at();

comment on table public.equipment_assets is
  'SHOW OS user-owned equipment inventory. RLS restricts every row to auth.uid().';

commit;
