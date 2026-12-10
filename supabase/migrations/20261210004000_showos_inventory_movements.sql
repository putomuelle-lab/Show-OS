-- SHOW OS · Immutable inventory movement ledger
-- The browser cannot write ledger rows directly; an authenticated RPC applies atomic stock changes.
alter table public.showos_inventory_items
  drop constraint if exists showos_inventory_items_quantity_check;
alter table public.showos_inventory_items
  add constraint showos_inventory_quantity_nonnegative check (quantity between 0 and 100000);

create unique index if not exists showos_inventory_items_id_user_unique
  on public.showos_inventory_items (id,user_id);

create table if not exists public.showos_inventory_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null,
  movement_type text not null check (movement_type in ('in','out','adjustment')),
  quantity_delta integer not null check (quantity_delta <> 0),
  quantity_before integer not null check (quantity_before between 0 and 100000),
  quantity_after integer not null check (quantity_after between 0 and 100000),
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  created_at timestamptz not null default now(),
  constraint showos_inventory_movements_math check (quantity_after = quantity_before + quantity_delta),
  constraint showos_inventory_movements_item_owner_fk
    foreign key (item_id,user_id) references public.showos_inventory_items(id,user_id)
);

create index if not exists showos_inventory_movements_user_created_idx
  on public.showos_inventory_movements (user_id,created_at desc);
create index if not exists showos_inventory_movements_item_created_idx
  on public.showos_inventory_movements (item_id,created_at desc);

alter table public.showos_inventory_movements enable row level security;
drop policy if exists "Users can view their SHOW OS inventory movements" on public.showos_inventory_movements;
create policy "Users can view their SHOW OS inventory movements"
  on public.showos_inventory_movements for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.showos_inventory_movements to authenticated;
revoke all on public.showos_inventory_movements from anon;
revoke insert,update,delete on public.showos_inventory_movements from authenticated;

create or replace function public.showos_inventory_record_movement(
  p_item_id uuid,
  p_movement_type text,
  p_quantity integer,
  p_reason text
)
returns public.showos_inventory_movements
language plpgsql
security definer
set search_path = ''
as $$
declare
  item_row public.showos_inventory_items%rowtype;
  movement_row public.showos_inventory_movements%rowtype;
  delta integer;
  next_quantity integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_movement_type is null or p_movement_type not in ('in','out','adjustment') then
    raise exception 'Invalid movement type' using errcode = '22023';
  end if;
  if p_quantity is null or p_quantity = 0 then
    raise exception 'Quantity must be a non-zero integer' using errcode = '22023';
  end if;
  if p_movement_type in ('in','out') and p_quantity < 1 then
    raise exception 'Inbound/outbound quantity must be positive' using errcode = '22023';
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 or char_length(p_reason) > 500 then
    raise exception 'A reason between 3 and 500 characters is required' using errcode = '22023';
  end if;

  select * into item_row
  from public.showos_inventory_items
  where id = p_item_id and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Inventory item not found for this user' using errcode = 'P0002';
  end if;
  if item_row.serial_number is not null then
    raise exception 'Serialised items require unit-level lifecycle tracking; use the item status instead' using errcode = '22023';
  end if;
  if item_row.status = 'retired' then
    raise exception 'Retired items cannot receive stock movements' using errcode = '22023';
  end if;

  delta := case p_movement_type
    when 'in' then p_quantity
    when 'out' then -p_quantity
    else p_quantity
  end;
  next_quantity := item_row.quantity + delta;
  if next_quantity < 0 or next_quantity > 100000 then
    raise exception 'Movement would put stock outside 0..100000 units' using errcode = '22023';
  end if;

  update public.showos_inventory_items
  set quantity = next_quantity
  where id = item_row.id and user_id = auth.uid();

  insert into public.showos_inventory_movements(
    user_id,item_id,movement_type,quantity_delta,quantity_before,quantity_after,reason
  ) values (
    auth.uid(),item_row.id,p_movement_type,delta,item_row.quantity,next_quantity,btrim(p_reason)
  ) returning * into movement_row;

  return movement_row;
end;
$$;

revoke all on function public.showos_inventory_record_movement(uuid,text,integer,text) from public;
revoke all on function public.showos_inventory_record_movement(uuid,text,integer,text) from anon;
grant execute on function public.showos_inventory_record_movement(uuid,text,integer,text) to authenticated;
