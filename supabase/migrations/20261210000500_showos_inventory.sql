-- SHOW OS · Inventory assets and stock register
create table if not exists public.showos_inventory_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  equipment_product_id uuid references public.equipment_products(id) on delete set null,
  item_name text not null check (char_length(btrim(item_name)) between 2 and 180),
  brand text check (brand is null or char_length(brand) <= 100),
  model text check (model is null or char_length(model) <= 120),
  serial_number text check (serial_number is null or char_length(serial_number) <= 120),
  asset_tag text check (asset_tag is null or char_length(btrim(asset_tag)) between 1 and 80),
  quantity integer not null default 1 check (quantity between 1 and 100000),
  item_condition text not null default 'good'
    check (item_condition in ('new','good','fair','damaged')),
  status text not null default 'available'
    check (status in ('available','reserved','maintenance','retired')),
  storage_location text check (storage_location is null or char_length(storage_location) <= 160),
  notes text check (notes is null or char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint showos_inventory_serial_quantity check (serial_number is null or quantity = 1)
);

create unique index if not exists showos_inventory_user_asset_tag_unique
  on public.showos_inventory_items (user_id, lower(asset_tag))
  where asset_tag is not null and btrim(asset_tag) <> '';
create unique index if not exists showos_inventory_user_serial_unique
  on public.showos_inventory_items (user_id, lower(serial_number))
  where serial_number is not null and btrim(serial_number) <> '';
create index if not exists showos_inventory_user_status_idx
  on public.showos_inventory_items (user_id,status,item_name);

alter table public.showos_inventory_items enable row level security;

drop policy if exists "Users can view their SHOW OS inventory" on public.showos_inventory_items;
create policy "Users can view their SHOW OS inventory"
  on public.showos_inventory_items for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can create their SHOW OS inventory" on public.showos_inventory_items;
create policy "Users can create their SHOW OS inventory"
  on public.showos_inventory_items for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update their SHOW OS inventory" on public.showos_inventory_items;
create policy "Users can update their SHOW OS inventory"
  on public.showos_inventory_items for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their SHOW OS inventory" on public.showos_inventory_items;
create policy "Users can delete their SHOW OS inventory"
  on public.showos_inventory_items for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select,insert,update,delete on public.showos_inventory_items to authenticated;
revoke all on public.showos_inventory_items from anon;

create or replace function public.showos_inventory_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists showos_inventory_updated_at on public.showos_inventory_items;
create trigger showos_inventory_updated_at
  before update on public.showos_inventory_items
  for each row execute function public.showos_inventory_set_updated_at();
