-- SHOW OS · Event-aware stock reservations
-- Reservations are append/update through narrowly scoped RPCs; direct client writes are revoked.
create table if not exists public.showos_inventory_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null,
  event_id uuid,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  quantity integer not null check (quantity between 1 and 100000),
  status text not null default 'reserved' check (status in ('reserved','cancelled','fulfilled')),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint showos_inventory_reservation_time check (ends_at > starts_at),
  constraint showos_inventory_reservation_item_owner_fk
    foreign key (item_id,user_id) references public.showos_inventory_items(id,user_id),
  constraint showos_inventory_reservation_event_owner_fk
    foreign key (event_id,user_id) references public.showos_events(id,user_id)
);

create index if not exists showos_inventory_reservations_user_dates_idx
  on public.showos_inventory_reservations (user_id,starts_at,ends_at)
  where status='reserved';
create index if not exists showos_inventory_reservations_item_dates_idx
  on public.showos_inventory_reservations (item_id,starts_at,ends_at)
  where status='reserved';

alter table public.showos_inventory_reservations enable row level security;
drop policy if exists "Users can view their SHOW OS inventory reservations" on public.showos_inventory_reservations;
create policy "Users can view their SHOW OS inventory reservations"
  on public.showos_inventory_reservations for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.showos_inventory_reservations to authenticated;
revoke all on public.showos_inventory_reservations from anon;
revoke insert,update,delete on public.showos_inventory_reservations from authenticated;

create or replace function public.showos_inventory_reservations_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists showos_inventory_reservations_updated_at on public.showos_inventory_reservations;
create trigger showos_inventory_reservations_updated_at
  before update on public.showos_inventory_reservations
  for each row execute function public.showos_inventory_reservations_set_updated_at();

create or replace function public.showos_inventory_reserve(
  p_item_id uuid,
  p_event_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_quantity integer,
  p_notes text default null
)
returns public.showos_inventory_reservations
language plpgsql
security definer
set search_path = ''
as $$
declare
  item_row public.showos_inventory_items%rowtype;
  reservation_row public.showos_inventory_reservations%rowtype;
  already_reserved integer;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at or p_ends_at <= now() then
    raise exception 'Reservation end must be after start and in the future' using errcode='22023';
  end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 100000 then
    raise exception 'Reservation quantity must be between 1 and 100000' using errcode='22023';
  end if;
  if p_notes is not null and char_length(p_notes)>1000 then
    raise exception 'Reservation notes are limited to 1000 characters' using errcode='22023';
  end if;

  select * into item_row from public.showos_inventory_items
  where id=p_item_id and user_id=auth.uid() for update;
  if not found then raise exception 'Inventory item not found for this user' using errcode='P0002'; end if;
  if item_row.serial_number is not null then
    raise exception 'Serialised items require unit-level reservation tracking' using errcode='22023';
  end if;
  if item_row.status='retired' or item_row.status='maintenance' then
    raise exception 'Item is not available for reservation' using errcode='22023';
  end if;

  if p_event_id is not null and not exists(
    select 1 from public.showos_events where id=p_event_id and user_id=auth.uid()
  ) then raise exception 'Event must belong to the same user' using errcode='23503'; end if;

  -- Evaluate peak concurrent occupancy, not the sum of every reservation
  -- that touches any part of the requested interval.
  select coalesce(max(coalesce(occupied.units,0)),0)::integer into already_reserved
  from (
    select p_starts_at as point
    union
    select starts_at
    from public.showos_inventory_reservations
    where item_id=p_item_id and user_id=auth.uid() and status='reserved'
      and starts_at > p_starts_at and starts_at < p_ends_at
      and ends_at > p_starts_at
  ) points
  left join lateral (
    select sum(r.quantity)::integer as units
    from public.showos_inventory_reservations r
    where r.item_id=p_item_id and r.user_id=auth.uid() and r.status='reserved'
      and r.starts_at <= points.point and r.ends_at > points.point
  ) occupied on true;

  if already_reserved + p_quantity > item_row.quantity then
    raise exception 'Reservation exceeds available stock for this time window' using errcode='23514';
  end if;

  insert into public.showos_inventory_reservations(
    user_id,item_id,event_id,starts_at,ends_at,quantity,status,notes
  ) values (
    auth.uid(),p_item_id,p_event_id,p_starts_at,p_ends_at,p_quantity,'reserved',nullif(btrim(p_notes),'')
  ) returning * into reservation_row;
  return reservation_row;
end;
$$;

create or replace function public.showos_inventory_cancel_reservation(p_reservation_id uuid)
returns public.showos_inventory_reservations
language plpgsql
security definer
set search_path = ''
as $$
declare reservation_row public.showos_inventory_reservations%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into reservation_row from public.showos_inventory_reservations
  where id=p_reservation_id and user_id=auth.uid() for update;
  if not found then raise exception 'Reservation not found for this user' using errcode='P0002'; end if;
  if reservation_row.status='cancelled' then return reservation_row; end if;
  if reservation_row.status='fulfilled' then raise exception 'A fulfilled reservation cannot be cancelled' using errcode='22023'; end if;
  update public.showos_inventory_reservations set status='cancelled'
  where id=reservation_row.id and user_id=auth.uid()
  returning * into reservation_row;
  return reservation_row;
end;
$$;

revoke all on function public.showos_inventory_reserve(uuid,uuid,timestamptz,timestamptz,integer,text) from public;
revoke all on function public.showos_inventory_reserve(uuid,uuid,timestamptz,timestamptz,integer,text) from anon;
grant execute on function public.showos_inventory_reserve(uuid,uuid,timestamptz,timestamptz,integer,text) to authenticated;
revoke all on function public.showos_inventory_cancel_reservation(uuid) from public;
revoke all on function public.showos_inventory_cancel_reservation(uuid) from anon;
grant execute on function public.showos_inventory_cancel_reservation(uuid) to authenticated;

-- Prevent an outbound stock movement from consuming units already reserved for any future/active event window.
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
  reserved_quantity integer;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_movement_type is null or p_movement_type not in ('in','out','adjustment') then
    raise exception 'Invalid movement type' using errcode='22023';
  end if;
  if p_quantity is null or p_quantity=0 then raise exception 'Quantity must be a non-zero integer' using errcode='22023'; end if;
  if p_movement_type in ('in','out') and p_quantity<1 then
    raise exception 'Inbound/outbound quantity must be positive' using errcode='22023';
  end if;
  if p_reason is null or char_length(btrim(p_reason))<3 or char_length(p_reason)>500 then
    raise exception 'A reason between 3 and 500 characters is required' using errcode='22023';
  end if;

  select * into item_row from public.showos_inventory_items
  where id=p_item_id and user_id=auth.uid() for update;
  if not found then raise exception 'Inventory item not found for this user' using errcode='P0002'; end if;
  if item_row.serial_number is not null then raise exception 'Serialised items require unit-level lifecycle tracking; use the item status instead' using errcode='22023'; end if;
  if item_row.status='retired' then raise exception 'Retired items cannot receive stock movements' using errcode='22023'; end if;

  delta:=case p_movement_type when 'in' then p_quantity when 'out' then -p_quantity else p_quantity end;
  next_quantity:=item_row.quantity+delta;
  if next_quantity<0 or next_quantity>100000 then raise exception 'Movement would put stock outside 0..100000 units' using errcode='22023'; end if;

  select coalesce(sum(quantity),0)::integer into reserved_quantity
  from public.showos_inventory_reservations
  where item_id=p_item_id and user_id=auth.uid() and status='reserved' and ends_at>now();
  if next_quantity<reserved_quantity then
    raise exception 'Movement would consume stock reserved for an event' using errcode='23514';
  end if;

  update public.showos_inventory_items set quantity=next_quantity
  where id=item_row.id and user_id=auth.uid();
  insert into public.showos_inventory_movements(
    user_id,item_id,movement_type,quantity_delta,quantity_before,quantity_after,reason
  ) values(auth.uid(),item_row.id,p_movement_type,delta,item_row.quantity,next_quantity,btrim(p_reason))
  returning * into movement_row;
  return movement_row;
end;
$$;

revoke all on function public.showos_inventory_record_movement(uuid,text,integer,text) from public;
revoke all on function public.showos_inventory_record_movement(uuid,text,integer,text) from anon;
grant execute on function public.showos_inventory_record_movement(uuid,text,integer,text) to authenticated;


create or replace function public.showos_inventory_fulfill_reservation(p_reservation_id uuid)
returns public.showos_inventory_reservations
language plpgsql
security definer
set search_path = ''
as $$
declare
  reservation_row public.showos_inventory_reservations%rowtype;
  item_row public.showos_inventory_items%rowtype;
  next_quantity integer;
  other_reserved integer;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into reservation_row from public.showos_inventory_reservations
  where id=p_reservation_id and user_id=auth.uid() for update;
  if not found then raise exception 'Reservation not found for this user' using errcode='P0002'; end if;
  if reservation_row.status<>'reserved' then raise exception 'Only active reservations can be fulfilled' using errcode='22023'; end if;
  if reservation_row.starts_at>now() or reservation_row.ends_at<=now() then
    raise exception 'Reservation can only be fulfilled during its scheduled time window' using errcode='22023';
  end if;

  select * into item_row from public.showos_inventory_items
  where id=reservation_row.item_id and user_id=auth.uid() for update;
  if not found then raise exception 'Inventory item not found for this user' using errcode='P0002'; end if;
  if item_row.serial_number is not null then raise exception 'Serialised items require unit-level fulfilment tracking' using errcode='22023'; end if;
  if item_row.status='retired' or item_row.status='maintenance' then raise exception 'Item is not available for dispatch' using errcode='22023'; end if;

  next_quantity:=item_row.quantity-reservation_row.quantity;
  if next_quantity<0 then raise exception 'Insufficient physical stock to fulfil this reservation' using errcode='23514'; end if;
  select coalesce(sum(quantity),0)::integer into other_reserved
  from public.showos_inventory_reservations
  where item_id=reservation_row.item_id and user_id=auth.uid()
    and status='reserved' and id<>reservation_row.id and ends_at>now();
  if next_quantity<other_reserved then
    raise exception 'Dispatch would consume units reserved for another event' using errcode='23514';
  end if;

  update public.showos_inventory_items set quantity=next_quantity
  where id=item_row.id and user_id=auth.uid();
  insert into public.showos_inventory_movements(
    user_id,item_id,movement_type,quantity_delta,quantity_before,quantity_after,reason
  ) values(
    auth.uid(),item_row.id,'out',-reservation_row.quantity,item_row.quantity,next_quantity,
    'Salida por reserva '||left(reservation_row.id::text,8)
  );
  update public.showos_inventory_reservations set status='fulfilled'
  where id=reservation_row.id and user_id=auth.uid()
  returning * into reservation_row;
  return reservation_row;
end;
$$;

revoke all on function public.showos_inventory_fulfill_reservation(uuid) from public;
revoke all on function public.showos_inventory_fulfill_reservation(uuid) from anon;
grant execute on function public.showos_inventory_fulfill_reservation(uuid) to authenticated;
