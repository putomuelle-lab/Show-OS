-- SHOW OS · Logistics movements and transport planning
create table if not exists public.showos_logistics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid references public.showos_events(id) on delete set null,
  project_id uuid references public.showos_projects(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 2 and 180),
  origin text not null check (char_length(btrim(origin)) between 2 and 240),
  destination text not null check (char_length(btrim(destination)) between 2 and 240),
  departure_at timestamptz,
  arrival_at timestamptz,
  return_at timestamptz,
  carrier text check (carrier is null or char_length(carrier) <= 160),
  vehicle text check (vehicle is null or char_length(vehicle) <= 120),
  reference_code text check (reference_code is null or char_length(reference_code) <= 80),
  status text not null default 'planned'
    check (status in ('planned','prepared','in_transit','delivered','returned','cancelled')),
  notes text check (notes is null or char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint showos_logistics_arrival_after_departure check (arrival_at is null or departure_at is null or arrival_at >= departure_at),
  constraint showos_logistics_return_after_arrival check (return_at is null or arrival_at is null or return_at >= arrival_at)
);
create index if not exists showos_logistics_user_status_idx
  on public.showos_logistics (user_id,status,departure_at);

alter table public.showos_logistics enable row level security;
drop policy if exists "Users can view their SHOW OS logistics" on public.showos_logistics;
create policy "Users can view their SHOW OS logistics"
  on public.showos_logistics for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists "Users can create their SHOW OS logistics" on public.showos_logistics;
create policy "Users can create their SHOW OS logistics"
  on public.showos_logistics for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists "Users can update their SHOW OS logistics" on public.showos_logistics;
create policy "Users can update their SHOW OS logistics"
  on public.showos_logistics for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists "Users can delete their SHOW OS logistics" on public.showos_logistics;
create policy "Users can delete their SHOW OS logistics"
  on public.showos_logistics for delete to authenticated using ((select auth.uid())=user_id);

grant select,insert,update,delete on public.showos_logistics to authenticated;
revoke all on public.showos_logistics from anon;

create or replace function public.showos_logistics_validate_tenant_refs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.event_id is not null and not exists(select 1 from public.showos_events x where x.id=new.event_id and x.user_id=new.user_id) then
    raise exception 'event_id must belong to the logistics user' using errcode='23503';
  end if;
  if new.project_id is not null and not exists(select 1 from public.showos_projects x where x.id=new.project_id and x.user_id=new.user_id) then
    raise exception 'project_id must belong to the logistics user' using errcode='23503';
  end if;
  return new;
end;
$$;
drop trigger if exists showos_logistics_tenant_refs on public.showos_logistics;
create trigger showos_logistics_tenant_refs
  before insert or update of user_id,event_id,project_id on public.showos_logistics
  for each row execute function public.showos_logistics_validate_tenant_refs();

create or replace function public.showos_logistics_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at=now(); return new; end;
$$;
drop trigger if exists showos_logistics_updated_at on public.showos_logistics;
create trigger showos_logistics_updated_at before update on public.showos_logistics
  for each row execute function public.showos_logistics_set_updated_at();
