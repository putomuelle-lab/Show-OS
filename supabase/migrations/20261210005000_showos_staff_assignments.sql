-- SHOW OS · Crew/event assignments with overlap protection
create unique index if not exists showos_staff_id_user_unique on public.showos_staff(id,user_id);
create unique index if not exists showos_events_id_user_unique_for_staff on public.showos_events(id,user_id);

create table if not exists public.showos_staff_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  staff_id uuid not null,
  event_id uuid not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  assigned_role text not null check (char_length(btrim(assigned_role)) between 2 and 100),
  status text not null default 'assigned' check (status in ('assigned','cancelled')),
  notes text check (notes is null or char_length(notes)<=1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint showos_staff_assignment_time check (ends_at>starts_at),
  constraint showos_staff_assignment_staff_owner_fk foreign key (staff_id,user_id) references public.showos_staff(id,user_id),
  constraint showos_staff_assignment_event_owner_fk foreign key (event_id,user_id) references public.showos_events(id,user_id)
);

create index if not exists showos_staff_assignments_user_dates_idx
  on public.showos_staff_assignments(user_id,starts_at,ends_at) where status='assigned';
create index if not exists showos_staff_assignments_staff_dates_idx
  on public.showos_staff_assignments(staff_id,starts_at,ends_at) where status='assigned';

alter table public.showos_staff_assignments enable row level security;
drop policy if exists "Users can view their SHOW OS staff assignments" on public.showos_staff_assignments;
create policy "Users can view their SHOW OS staff assignments"
  on public.showos_staff_assignments for select to authenticated
  using ((select auth.uid())=user_id);
grant select on public.showos_staff_assignments to authenticated;
revoke all on public.showos_staff_assignments from anon;
revoke insert,update,delete on public.showos_staff_assignments from authenticated;

create or replace function public.showos_staff_assign(
  p_staff_id uuid,
  p_event_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_assigned_role text,
  p_notes text default null
)
returns public.showos_staff_assignments
language plpgsql
security definer
set search_path = ''
as $$
declare
  staff_row public.showos_staff%rowtype;
  assignment_row public.showos_staff_assignments%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_starts_at is null or p_ends_at is null or p_ends_at<=p_starts_at or p_ends_at<=now() then
    raise exception 'Assignment end must be after start and in the future' using errcode='22023';
  end if;
  if p_assigned_role is null or char_length(btrim(p_assigned_role))<2 or char_length(p_assigned_role)>100 then
    raise exception 'Assignment role is required (2..100 characters)' using errcode='22023';
  end if;
  if p_notes is not null and char_length(p_notes)>1000 then raise exception 'Notes limited to 1000 characters' using errcode='22023'; end if;

  select * into staff_row from public.showos_staff
  where id=p_staff_id and user_id=auth.uid() for update;
  if not found then raise exception 'Professional not found for this user' using errcode='P0002'; end if;
  if staff_row.status='unavailable' then raise exception 'Professional is marked unavailable' using errcode='22023'; end if;
  if not exists(select 1 from public.showos_events where id=p_event_id and user_id=auth.uid()) then
    raise exception 'Event must belong to the same user' using errcode='23503';
  end if;
  if exists(
    select 1 from public.showos_staff_assignments
    where staff_id=p_staff_id and user_id=auth.uid() and status='assigned'
      and tstzrange(starts_at,ends_at,'[)') && tstzrange(p_starts_at,p_ends_at,'[)')
  ) then raise exception 'Professional already has an overlapping assignment' using errcode='23P01'; end if;

  insert into public.showos_staff_assignments(
    user_id,staff_id,event_id,starts_at,ends_at,assigned_role,status,notes
  ) values(auth.uid(),p_staff_id,p_event_id,p_starts_at,p_ends_at,btrim(p_assigned_role),'assigned',nullif(btrim(p_notes),''))
  returning * into assignment_row;
  return assignment_row;
end;
$$;

create or replace function public.showos_staff_cancel_assignment(p_assignment_id uuid)
returns public.showos_staff_assignments
language plpgsql
security definer
set search_path = ''
as $$
declare assignment_row public.showos_staff_assignments%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into assignment_row from public.showos_staff_assignments
  where id=p_assignment_id and user_id=auth.uid() for update;
  if not found then raise exception 'Assignment not found for this user' using errcode='P0002'; end if;
  if assignment_row.status='cancelled' then return assignment_row; end if;
  update public.showos_staff_assignments set status='cancelled'
  where id=assignment_row.id and user_id=auth.uid() returning * into assignment_row;
  return assignment_row;
end;
$$;

revoke all on function public.showos_staff_assign(uuid,uuid,timestamptz,timestamptz,text,text) from public;
revoke all on function public.showos_staff_assign(uuid,uuid,timestamptz,timestamptz,text,text) from anon;
grant execute on function public.showos_staff_assign(uuid,uuid,timestamptz,timestamptz,text,text) to authenticated;
revoke all on function public.showos_staff_cancel_assignment(uuid) from public;
revoke all on function public.showos_staff_cancel_assignment(uuid) from anon;
grant execute on function public.showos_staff_cancel_assignment(uuid) to authenticated;
