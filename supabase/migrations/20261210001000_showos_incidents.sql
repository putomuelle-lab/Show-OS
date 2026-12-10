-- SHOW OS · Operational incidents and safety/technical issues
create table if not exists public.showos_incidents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid references public.showos_events(id) on delete set null,
  project_id uuid references public.showos_projects(id) on delete set null,
  inventory_item_id uuid references public.showos_inventory_items(id) on delete set null,
  assigned_staff_id uuid references public.showos_staff(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 2 and 180),
  description text check (description is null or char_length(description) <= 5000),
  category text not null default 'production'
    check (category in ('technical','safety','logistics','production','other')),
  severity text not null default 'medium'
    check (severity in ('low','medium','high','critical')),
  status text not null default 'open'
    check (status in ('open','in_progress','resolved','closed')),
  reported_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint showos_incidents_resolution_state check (
    (status in ('resolved','closed') and resolved_at is not null)
    or (status in ('open','in_progress') and resolved_at is null)
  )
);

create index if not exists showos_incidents_user_status_idx
  on public.showos_incidents (user_id,status,severity,reported_at desc);
create index if not exists showos_incidents_event_idx
  on public.showos_incidents (event_id) where event_id is not null;

alter table public.showos_incidents enable row level security;
drop policy if exists "Users can view their SHOW OS incidents" on public.showos_incidents;
create policy "Users can view their SHOW OS incidents"
  on public.showos_incidents for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can create their SHOW OS incidents" on public.showos_incidents;
create policy "Users can create their SHOW OS incidents"
  on public.showos_incidents for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update their SHOW OS incidents" on public.showos_incidents;
create policy "Users can update their SHOW OS incidents"
  on public.showos_incidents for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their SHOW OS incidents" on public.showos_incidents;
create policy "Users can delete their SHOW OS incidents"
  on public.showos_incidents for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select,insert,update,delete on public.showos_incidents to authenticated;
revoke all on public.showos_incidents from anon;

create or replace function public.showos_incidents_validate_tenant_refs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.event_id is not null and not exists(select 1 from public.showos_events x where x.id=new.event_id and x.user_id=new.user_id) then
    raise exception 'event_id must belong to the incident user' using errcode='23503';
  end if;
  if new.project_id is not null and not exists(select 1 from public.showos_projects x where x.id=new.project_id and x.user_id=new.user_id) then
    raise exception 'project_id must belong to the incident user' using errcode='23503';
  end if;
  if new.inventory_item_id is not null and not exists(select 1 from public.showos_inventory_items x where x.id=new.inventory_item_id and x.user_id=new.user_id) then
    raise exception 'inventory_item_id must belong to the incident user' using errcode='23503';
  end if;
  if new.assigned_staff_id is not null and not exists(select 1 from public.showos_staff x where x.id=new.assigned_staff_id and x.user_id=new.user_id) then
    raise exception 'assigned_staff_id must belong to the incident user' using errcode='23503';
  end if;
  return new;
end;
$$;
drop trigger if exists showos_incidents_tenant_refs on public.showos_incidents;
create trigger showos_incidents_tenant_refs
  before insert or update of user_id,event_id,project_id,inventory_item_id,assigned_staff_id
  on public.showos_incidents for each row
  execute function public.showos_incidents_validate_tenant_refs();

create or replace function public.showos_incidents_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at=now();
  return new;
end;
$$;
drop trigger if exists showos_incidents_updated_at on public.showos_incidents;
create trigger showos_incidents_updated_at
  before update on public.showos_incidents for each row
  execute function public.showos_incidents_set_updated_at();


-- Resolution time is set by the database, not trusted from the browser.
create or replace function public.showos_incidents_set_resolution_time()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status in ('resolved','closed') then
    if tg_op = 'UPDATE' and old.status in ('resolved','closed') and old.resolved_at is not null then
      new.resolved_at = old.resolved_at;
    else
      new.resolved_at = now();
    end if;
  else
    new.resolved_at = null;
  end if;
  return new;
end;
$$;
drop trigger if exists showos_incidents_resolution_time on public.showos_incidents;
create trigger showos_incidents_resolution_time
  before insert or update of status,resolved_at
  on public.showos_incidents for each row
  execute function public.showos_incidents_set_resolution_time();
