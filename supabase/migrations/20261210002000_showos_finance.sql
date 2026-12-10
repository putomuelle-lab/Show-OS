-- SHOW OS · Internal finance ledger (not an invoicing or tax-compliance system)
create table if not exists public.showos_finance_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid references public.showos_companies(id) on delete set null,
  event_id uuid references public.showos_events(id) on delete set null,
  project_id uuid references public.showos_projects(id) on delete set null,
  entry_type text not null check (entry_type in ('income','expense')),
  concept text not null check (char_length(btrim(concept)) between 2 and 180),
  net_amount numeric(12,2) not null check (net_amount > 0),
  tax_rate numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  tax_amount numeric(12,2) generated always as (round(net_amount * tax_rate / 100, 2)) stored,
  gross_amount numeric(12,2) generated always as (net_amount + round(net_amount * tax_rate / 100, 2)) stored,
  currency char(3) not null default 'EUR' check (currency = 'EUR'),
  entry_date date not null default current_date,
  due_date date,
  status text not null default 'pending'
    check (status in ('draft','pending','paid','overdue','cancelled')),
  paid_at timestamptz,
  invoice_reference text check (invoice_reference is null or char_length(invoice_reference) <= 80),
  notes text check (notes is null or char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint showos_finance_gross_bound check (net_amount + round(net_amount * tax_rate / 100, 2) <= 9999999999.99),
  constraint showos_finance_due_after_entry check (due_date is null or due_date >= entry_date),
  constraint showos_finance_paid_state check (
    (status='paid' and paid_at is not null) or (status<>'paid' and paid_at is null)
  )
);

create unique index if not exists showos_finance_user_invoice_ref_unique
  on public.showos_finance_entries(user_id,lower(invoice_reference))
  where invoice_reference is not null and btrim(invoice_reference)<>'';
create index if not exists showos_finance_user_date_idx
  on public.showos_finance_entries(user_id,entry_date desc,status);

alter table public.showos_finance_entries enable row level security;
drop policy if exists "Users can view their SHOW OS finance" on public.showos_finance_entries;
create policy "Users can view their SHOW OS finance"
  on public.showos_finance_entries for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists "Users can create their SHOW OS finance" on public.showos_finance_entries;
create policy "Users can create their SHOW OS finance"
  on public.showos_finance_entries for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists "Users can update their SHOW OS finance" on public.showos_finance_entries;
create policy "Users can update their SHOW OS finance"
  on public.showos_finance_entries for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists "Users can delete their SHOW OS finance" on public.showos_finance_entries;
create policy "Users can delete their SHOW OS finance"
  on public.showos_finance_entries for delete to authenticated using ((select auth.uid())=user_id);

grant select,insert,update,delete on public.showos_finance_entries to authenticated;
revoke all on public.showos_finance_entries from anon;

create or replace function public.showos_finance_validate_tenant_refs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.company_id is not null and not exists(select 1 from public.showos_companies x where x.id=new.company_id and x.user_id=new.user_id) then
    raise exception 'company_id must belong to the finance user' using errcode='23503';
  end if;
  if new.event_id is not null and not exists(select 1 from public.showos_events x where x.id=new.event_id and x.user_id=new.user_id) then
    raise exception 'event_id must belong to the finance user' using errcode='23503';
  end if;
  if new.project_id is not null and not exists(select 1 from public.showos_projects x where x.id=new.project_id and x.user_id=new.user_id) then
    raise exception 'project_id must belong to the finance user' using errcode='23503';
  end if;
  return new;
end;
$$;
drop trigger if exists showos_finance_tenant_refs on public.showos_finance_entries;
create trigger showos_finance_tenant_refs
  before insert or update of user_id,company_id,event_id,project_id
  on public.showos_finance_entries for each row
  execute function public.showos_finance_validate_tenant_refs();

create or replace function public.showos_finance_set_paid_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status='paid' then
    if tg_op='UPDATE' and old.status='paid' and old.paid_at is not null then
      new.paid_at=old.paid_at;
    else
      new.paid_at=now();
    end if;
  else
    new.paid_at=null;
  end if;
  return new;
end;
$$;
drop trigger if exists showos_finance_paid_at on public.showos_finance_entries;
create trigger showos_finance_paid_at
  before insert or update of status,paid_at on public.showos_finance_entries
  for each row execute function public.showos_finance_set_paid_at();

create or replace function public.showos_finance_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at=now(); return new; end;
$$;
drop trigger if exists showos_finance_updated_at on public.showos_finance_entries;
create trigger showos_finance_updated_at before update on public.showos_finance_entries
  for each row execute function public.showos_finance_set_updated_at();
