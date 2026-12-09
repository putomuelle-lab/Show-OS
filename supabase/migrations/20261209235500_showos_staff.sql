-- SHOW OS · Crew directory
create table if not exists public.showos_staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 160),
  professional_role text not null check (char_length(btrim(professional_role)) between 2 and 80),
  email text check (email is null or char_length(email) <= 254),
  phone text check (phone is null or char_length(phone) <= 40),
  status text not null default 'available'
    check (status in ('available','assigned','unavailable')),
  skills text[] not null default '{}'
    check (cardinality(skills) <= 30 and array_position(skills, null) is null),
  certifications text[] not null default '{}'
    check (cardinality(certifications) <= 30 and array_position(certifications, null) is null),
  notes text check (notes is null or char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists showos_staff_user_status_idx
  on public.showos_staff (user_id,status,full_name);
alter table public.showos_staff enable row level security;

drop policy if exists "Users can view their SHOW OS staff" on public.showos_staff;
create policy "Users can view their SHOW OS staff"
  on public.showos_staff for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can create their SHOW OS staff" on public.showos_staff;
create policy "Users can create their SHOW OS staff"
  on public.showos_staff for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update their SHOW OS staff" on public.showos_staff;
create policy "Users can update their SHOW OS staff"
  on public.showos_staff for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their SHOW OS staff" on public.showos_staff;
create policy "Users can delete their SHOW OS staff"
  on public.showos_staff for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select,insert,update,delete on public.showos_staff to authenticated;
revoke all on public.showos_staff from anon;

create or replace function public.showos_staff_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists showos_staff_updated_at on public.showos_staff;
create trigger showos_staff_updated_at
  before update on public.showos_staff
  for each row execute function public.showos_staff_set_updated_at();


create or replace function public.showos_staff_validate_lists()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1
    from unnest(coalesce(new.skills, array[]::text[]) || coalesce(new.certifications, array[]::text[])) as item(value)
    where char_length(item.value) > 80
  ) then
    raise exception 'Each skill or certification must be 80 characters or fewer'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
drop trigger if exists showos_staff_validate_lists on public.showos_staff;
create trigger showos_staff_validate_lists
  before insert or update of skills, certifications
  on public.showos_staff
  for each row execute function public.showos_staff_validate_lists();
