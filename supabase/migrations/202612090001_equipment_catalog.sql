-- SHOW OS Equipment Library
-- Canonical product identity is separate from source records and fixture profiles.
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

create table if not exists public.equipment_manufacturers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  normalized_name text not null unique,
  website_url text,
  created_at timestamptz not null default now()
);
create table if not exists public.equipment_sources (
  id uuid primary key default gen_random_uuid(),
  source_key text not null unique,
  name text not null,
  base_url text not null,
  source_type text not null check (source_type in ('open_api','open_dataset','manufacturer','licensed_feed','manual')),
  license_name text, license_url text,
  reuse_policy text not null default 'review_required' check (reuse_policy in ('open','attribution','licensed','link_only','review_required')),
  enabled boolean not null default false, notes text, created_at timestamptz not null default now()
);
create table if not exists public.equipment_products (
  id uuid primary key default gen_random_uuid(),
  canonical_key text not null unique,
  manufacturer_id uuid references public.equipment_manufacturers(id),
  brand text not null, model text not null, variant text, revision text,
  category text not null check (category in ('LX','SO','VIDEO','DJ','LED','CABLE','OTHER')),
  equipment_type text not null, product_family text,
  release_year integer check (release_year between 1950 and 2100),
  discontinued_year integer check (discontinued_year between 1950 and 2100),
  country_of_origin text, description text, manufacturer_url text, image_url text,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','source_checked','manufacturer_verified','community_verified','disputed')),
  last_verified_at timestamptz,
  search_document tsvector generated always as (
    setweight(to_tsvector('simple',coalesce(brand,'')),'A') ||
    setweight(to_tsvector('simple',coalesce(model,'')),'A') ||
    setweight(to_tsvector('simple',coalesce(variant,'')),'B') ||
    setweight(to_tsvector('simple',coalesce(equipment_type,'')),'B') ||
    setweight(to_tsvector('simple',coalesce(product_family,'')),'C')
  ) stored,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.equipment_product_sources (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.equipment_products(id) on delete cascade,
  source_id uuid not null references public.equipment_sources(id),
  source_record_id text not null, source_url text, source_license text,
  source_payload jsonb not null default '{}'::jsonb, imported_at timestamptz not null default now(),
  unique(source_id,source_record_id)
);
create table if not exists public.equipment_specs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.equipment_products(id) on delete cascade,
  spec_key text not null, spec_value jsonb not null, unit text,
  source_id uuid references public.equipment_sources(id), verified boolean not null default false,
  updated_at timestamptz not null default now(), unique(product_id,spec_key,source_id)
);
create table if not exists public.equipment_profiles (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.equipment_products(id) on delete cascade,
  profile_type text not null check (profile_type in ('GDTF','DMX','MVR','CAD','MANUAL','IES','OTHER')),
  profile_name text not null, profile_version text, download_url text, checksum_sha256 text,
  license_name text, source_id uuid references public.equipment_sources(id), created_at timestamptz not null default now()
);
create table if not exists public.equipment_import_runs (
  id uuid primary key default gen_random_uuid(), source_id uuid not null references public.equipment_sources(id),
  status text not null default 'running' check (status in ('running','completed','failed','partial')),
  records_seen bigint not null default 0, records_inserted bigint not null default 0,
  records_updated bigint not null default 0, records_skipped bigint not null default 0,
  error_message text, started_at timestamptz not null default now(), finished_at timestamptz
);

create index if not exists equipment_products_category_idx on public.equipment_products(category);
create index if not exists equipment_products_brand_idx on public.equipment_products(brand);
create index if not exists equipment_products_search_idx on public.equipment_products using gin(search_document);
create index if not exists equipment_products_brand_trgm_idx on public.equipment_products using gin(brand gin_trgm_ops);
create index if not exists equipment_products_model_trgm_idx on public.equipment_products using gin(model gin_trgm_ops);
create index if not exists equipment_product_sources_product_idx on public.equipment_product_sources(product_id);
create index if not exists equipment_specs_product_idx on public.equipment_specs(product_id);

alter table public.equipment_manufacturers enable row level security;
alter table public.equipment_sources enable row level security;
alter table public.equipment_products enable row level security;
alter table public.equipment_product_sources enable row level security;
alter table public.equipment_specs enable row level security;
alter table public.equipment_profiles enable row level security;
alter table public.equipment_import_runs enable row level security;

drop policy if exists "equipment products are readable" on public.equipment_products;
create policy "equipment products are readable" on public.equipment_products for select to anon, authenticated using (true);
drop policy if exists "equipment manufacturers are readable" on public.equipment_manufacturers;
create policy "equipment manufacturers are readable" on public.equipment_manufacturers for select to anon, authenticated using (true);
drop policy if exists "equipment profiles are readable" on public.equipment_profiles;
create policy "equipment profiles are readable" on public.equipment_profiles for select to anon, authenticated using (true);
drop policy if exists "equipment specs are readable" on public.equipment_specs;
create policy "equipment specs are readable" on public.equipment_specs for select to anon, authenticated using (true);

-- Explicit Data API grants: recent Supabase projects no longer expose new tables automatically.
grant select on public.equipment_products, public.equipment_manufacturers, public.equipment_profiles, public.equipment_specs to anon, authenticated;
revoke all on public.equipment_sources, public.equipment_product_sources, public.equipment_import_runs from anon, authenticated;
grant all on public.equipment_manufacturers, public.equipment_sources, public.equipment_products, public.equipment_product_sources, public.equipment_specs, public.equipment_profiles, public.equipment_import_runs to service_role;

insert into public.equipment_sources(source_key,name,base_url,source_type,license_name,license_url,reuse_policy,enabled,notes)
values
 ('gdtf-lights','GDTF Lights Fixture API','https://gdtf-lights.com/api/catalog/list','open_api',null,'https://gdtf-lights.com/api','review_required',false,'Public read-only API. Confirm reuse and redistribution terms before bulk republication.'),
 ('open-fixture-library','Open Fixture Library','https://github.com/OpenLightingProject/open-fixture-library','open_dataset','MIT','https://github.com/OpenLightingProject/open-fixture-library/blob/master/LICENSE','attribution',false,'Open source fixture definitions; preserve attribution and license notices.'),
 ('licensed-catalog-csv','Licensed supplier/manufacturer CSV feeds','https://show-os.local/imports','licensed_feed',null,null,'review_required',false,'Generic CSV ingestion. Enable only after the specific feed license/permission is recorded and the source row is configured.'),
 ('mouser-search-api','Mouser Search API','https://api.mouser.com/api/v2/search/keywordandmanufacturer','open_api',null,'https://www.mouser.com/en/api-search/','review_required',false,'API key required. Review Mouser API Terms for caching, attribution, display and retention before enabling bulk ingestion.')
on conflict(source_key) do update set name=excluded.name,base_url=excluded.base_url,notes=excluded.notes;

-- Invoker rights: only service_role has EXECUTE, and service_role bypasses RLS by design.
create or replace function public.equipment_catalog_upsert(p jsonb)
returns uuid language plpgsql security invoker set search_path = public
as $$
declare
  v_product_id uuid; v_manufacturer_id uuid; v_source_id uuid;
  v_brand text := trim(coalesce(p->>'brand',''));
  v_model text := trim(coalesce(p->>'model',''));
  v_variant text := nullif(trim(coalesce(p->>'variant','')),'');
  v_revision text := nullif(trim(coalesce(p->>'revision','')),'');
  v_category text := upper(coalesce(p->>'category','OTHER'));
  v_key text;
begin
  if v_brand = '' or v_model = '' then raise exception 'brand and model are required'; end if;
  if v_category not in ('LX','SO','VIDEO','DJ','LED','CABLE','OTHER') then v_category := 'OTHER'; end if;
  v_key := lower(regexp_replace(v_brand || '|' || v_model || '|' || coalesce(v_variant,'') || '|' || coalesce(v_revision,''), '[^a-zA-Z0-9|]+', '', 'g'));
  insert into public.equipment_manufacturers(name,normalized_name,website_url)
  values(v_brand,lower(regexp_replace(v_brand,'[^a-zA-Z0-9]+','','g')),nullif(p->>'manufacturer_url',''))
  on conflict(normalized_name) do update set name=excluded.name
  returning id into v_manufacturer_id;
  insert into public.equipment_products(canonical_key,manufacturer_id,brand,model,variant,revision,category,equipment_type,product_family,release_year,country_of_origin,description,manufacturer_url,verification_status)
  values(v_key,v_manufacturer_id,v_brand,v_model,v_variant,v_revision,v_category,coalesce(nullif(p->>'equipment_type',''),'Equipo'),nullif(p->>'product_family',''),nullif(p->>'release_year','')::integer,nullif(p->>'country_of_origin',''),nullif(p->>'description',''),nullif(p->>'manufacturer_url',''),coalesce(nullif(p->>'verification_status',''),'unverified'))
  on conflict(canonical_key) do update set manufacturer_id=excluded.manufacturer_id,category=excluded.category,equipment_type=excluded.equipment_type,
    product_family=coalesce(excluded.product_family,equipment_products.product_family),
    release_year=coalesce(excluded.release_year,equipment_products.release_year),
    country_of_origin=coalesce(excluded.country_of_origin,equipment_products.country_of_origin),
    description=coalesce(excluded.description,equipment_products.description),
    manufacturer_url=coalesce(excluded.manufacturer_url,equipment_products.manufacturer_url),updated_at=now()
  returning id into v_product_id;
  if nullif(p->>'source_key','') is not null and nullif(p->>'source_record_id','') is not null then
    select id into v_source_id from public.equipment_sources where source_key=p->>'source_key';
    if v_source_id is not null then
      insert into public.equipment_product_sources(product_id,source_id,source_record_id,source_url,source_license,source_payload)
      values(v_product_id,v_source_id,p->>'source_record_id',nullif(p->>'source_url',''),nullif(p->>'source_license',''),coalesce(p->'source_payload','{}'::jsonb))
      on conflict(source_id,source_record_id) do update set product_id=excluded.product_id,source_url=excluded.source_url,source_payload=excluded.source_payload,imported_at=now();
    end if;
  end if;
  return v_product_id;
end;
$$;
revoke all on function public.equipment_catalog_upsert(jsonb) from public, anon, authenticated;
grant execute on function public.equipment_catalog_upsert(jsonb) to service_role;
