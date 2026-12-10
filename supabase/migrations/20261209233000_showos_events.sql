-- SHOW OS · Events module
-- Apply only after reviewing the target Supabase project and taking a backup.
create table if not exists public.showos_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 160),
  client_name text check (client_name is null or char_length(client_name) <= 160),
  venue text check (venue is null or char_length(venue) <= 200),
  starts_at timestamptz not null,
  ends_at timestamptz,
  status text not null default 'draft'
    check (status in ('draft','confirmed','in_progress','completed','cancelled')),
  notes text check (notes is null or char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint showos_events_end_after_start check (ends_at is null or ends_at >= starts_at)
);

create index if not exists showos_events_user_start_idx
  on public.showos_events (user_id, starts_at desc);

alter table public.showos_events enable row level security;

drop policy if exists "Users can view their SHOW OS events" on public.showos_events;
create policy "Users can view their SHOW OS events"
  on public.showos_events for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their SHOW OS events" on public.showos_events;
create policy "Users can create their SHOW OS events"
  on public.showos_events for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their SHOW OS events" on public.showos_events;
create policy "Users can update their SHOW OS events"
  on public.showos_events for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their SHOW OS events" on public.showos_events;
create policy "Users can delete their SHOW OS events"
  on public.showos_events for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.showos_events to authenticated;
revoke all on public.showos_events from anon;

create or replace function public.showos_events_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists showos_events_updated_at on public.showos_events;
create trigger showos_events_updated_at
  before update on public.showos_events
  for each row execute function public.showos_events_set_updated_at();
