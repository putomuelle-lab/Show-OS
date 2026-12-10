-- SHOW OS · Unit-level lifecycle and immutable audit for serialised assets.
create table if not exists public.showos_inventory_unit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null,
  previous_status text not null check (previous_status in ('available','reserved','maintenance','retired')),
  next_status text not null check (next_status in ('available','reserved','maintenance','retired')),
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  created_at timestamptz not null default now(),
  constraint showos_inventory_unit_events_item_owner_fk
    foreign key (item_id,user_id) references public.showos_inventory_items(id,user_id)
);
create index if not exists showos_inventory_unit_events_user_created_idx
  on public.showos_inventory_unit_events(user_id,created_at desc);
create index if not exists showos_inventory_unit_events_item_created_idx
  on public.showos_inventory_unit_events(item_id,created_at desc);

alter table public.showos_inventory_unit_events enable row level security;
drop policy if exists "Users can view their SHOW OS inventory unit events" on public.showos_inventory_unit_events;
create policy "Users can view their SHOW OS inventory unit events"
  on public.showos_inventory_unit_events for select to authenticated
  using ((select auth.uid())=user_id);
grant select on public.showos_inventory_unit_events to authenticated;
revoke all on public.showos_inventory_unit_events from anon;
revoke insert,update,delete on public.showos_inventory_unit_events from authenticated;


-- Prevent direct client updates from bypassing the serialised-asset audit RPC.
create or replace function public.showos_inventory_guard_unit_status()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  if tg_op='INSERT' then
    if new.serial_number is not null and new.status='reserved' then
      raise exception 'Serialised assets cannot be inserted as reserved' using errcode='22023';
    end if;
    return new;
  end if;
  if (old.serial_number is not null or new.serial_number is not null) and new.status is distinct from old.status
     and current_setting('showos.allow_unit_status_transition',true) is distinct from 'on' then
    raise exception 'Serialised asset status must be changed through the audited lifecycle RPC'
      using errcode='42501';
  end if;
  return new;
end;
$;
drop trigger if exists showos_inventory_guard_unit_status on public.showos_inventory_items;
create trigger showos_inventory_guard_unit_status
  before insert or update of status on public.showos_inventory_items
  for each row execute function public.showos_inventory_guard_unit_status();

create or replace function public.showos_inventory_set_unit_status(
  p_item_id uuid,
  p_next_status text,
  p_reason text
)
returns public.showos_inventory_unit_events
language plpgsql
security definer
set search_path = ''
as $$
declare
  item_row public.showos_inventory_items%rowtype;
  event_row public.showos_inventory_unit_events%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_next_status is null or p_next_status not in ('available','maintenance','retired') then
    raise exception 'Invalid serialised unit status' using errcode='22023';
  end if;
  if p_reason is null or char_length(btrim(p_reason))<3 or char_length(p_reason)>500 then
    raise exception 'A reason between 3 and 500 characters is required' using errcode='22023';
  end if;
  select * into item_row from public.showos_inventory_items
  where id=p_item_id and user_id=auth.uid() for update;
  if not found then raise exception 'Inventory item not found for this user' using errcode='P0002'; end if;
  if item_row.serial_number is null or item_row.quantity<>1 then
    raise exception 'Unit lifecycle is only available for individual serialised assets' using errcode='22023';
  end if;
  if item_row.status='retired' then raise exception 'Retired assets are terminal and cannot be reactivated' using errcode='22023'; end if;
  if item_row.status=p_next_status then raise exception 'Asset already has this status' using errcode='22023'; end if;
  if item_row.status='reserved' then
    if p_next_status not in ('available','maintenance','retired') then
      raise exception 'Invalid transition from reserved' using errcode='22023';
    end if;
  elsif item_row.status='available' then
    if p_next_status not in ('maintenance','retired') then raise exception 'Invalid transition from available' using errcode='22023'; end if;
  elsif item_row.status='maintenance' then
    if p_next_status not in ('available','retired') then raise exception 'Invalid transition from maintenance' using errcode='22023'; end if;
  end if;

  perform set_config('showos.allow_unit_status_transition','on',true);
  update public.showos_inventory_items set status=p_next_status
  where id=item_row.id and user_id=auth.uid();
  insert into public.showos_inventory_unit_events(user_id,item_id,previous_status,next_status,reason)
  values(auth.uid(),item_row.id,item_row.status,p_next_status,btrim(p_reason))
  returning * into event_row;
  return event_row;
end;
$$;
revoke all on function public.showos_inventory_set_unit_status(uuid,text,text) from public;
revoke all on function public.showos_inventory_set_unit_status(uuid,text,text) from anon;
grant execute on function public.showos_inventory_set_unit_status(uuid,text,text) to authenticated;
