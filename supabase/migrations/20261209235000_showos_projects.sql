-- SHOW OS · Projects and delivery tracking
-- Depends on showos_events and showos_companies migrations.
create table if not exists public.showos_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 180),
  project_code text,
  company_id uuid references public.showos_companies(id) on delete set null,
  event_id uuid references public.showos_events(id) on delete set null,
  status text not null default 'planning'
    check (status in ('planning','active','on_hold','completed','cancelled')),
  priority text not null default 'normal'
    check (priority in ('low','normal','high','critical')),
  starts_at date,
  due_at date,
  budget_estimate numeric(12,2) check (budget_estimate is null or budget_estimate >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint showos_projects_due_after_start check (due_at is null or starts_at is null or due_at >= starts_at)
);

create unique index if not exists showos_projects_user_code_unique
  on public.showos_projects (user_id, lower(project_code))
  where project_code is not null and btrim(project_code) <> '';
create index if not exists showos_projects_user_status_idx
  on public.showos_projects (user_id, status, due_at);

alter table public.showos_projects enable row level security;

drop policy if exists "Users can view their SHOW OS projects" on public.showos_projects;
create policy "Users can view their SHOW OS projects"
  on public.showos_projects for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can create their SHOW OS projects" on public.showos_projects;
create policy "Users can create their SHOW OS projects"
  on public.showos_projects for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update their SHOW OS projects" on public.showos_projects;
create policy "Users can update their SHOW OS projects"
  on public.showos_projects for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their SHOW OS projects" on public.showos_projects;
create policy "Users can delete their SHOW OS projects"
  on public.showos_projects for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.showos_projects to authenticated;
revoke all on public.showos_projects from anon;

create or replace function public.showos_projects_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists showos_projects_updated_at on public.showos_projects;
create trigger showos_projects_updated_at
  before update on public.showos_projects
  for each row execute function public.showos_projects_set_updated_at();
