-- SHOW OS · Companies directory
-- Apply after backup and validation in staging.
create table if not exists public.showos_companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 180),
  company_type text not null default 'client'
    check (company_type in ('client','supplier','partner','other')),
  tax_id text check (tax_id is null or char_length(tax_id) <= 32),
  email text check (email is null or char_length(email) <= 254),
  phone text check (phone is null or char_length(phone) <= 40),
  website text check (website is null or char_length(website) <= 500),
  address text check (address is null or char_length(address) <= 300),
  notes text check (notes is null or char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists showos_companies_user_name_unique
  on public.showos_companies (user_id, lower(name));
create index if not exists showos_companies_user_created_idx
  on public.showos_companies (user_id, created_at desc);

alter table public.showos_companies enable row level security;

drop policy if exists "Users can view their SHOW OS companies" on public.showos_companies;
create policy "Users can view their SHOW OS companies"
  on public.showos_companies for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can create their SHOW OS companies" on public.showos_companies;
create policy "Users can create their SHOW OS companies"
  on public.showos_companies for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update their SHOW OS companies" on public.showos_companies;
create policy "Users can update their SHOW OS companies"
  on public.showos_companies for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their SHOW OS companies" on public.showos_companies;
create policy "Users can delete their SHOW OS companies"
  on public.showos_companies for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.showos_companies to authenticated;
revoke all on public.showos_companies from anon;

create or replace function public.showos_companies_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists showos_companies_updated_at on public.showos_companies;
create trigger showos_companies_updated_at
  before update on public.showos_companies
  for each row execute function public.showos_companies_set_updated_at();
