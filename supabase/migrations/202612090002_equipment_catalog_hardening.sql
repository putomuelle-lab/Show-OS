-- SHOW OS Equipment Library hardening v2
-- Applied to Supabase project lxcfpuwmfheyauluotsv on 2026-12-09.
-- Correct the initial seed's overly broad verification flags: no value has
-- completed a per-field independent review yet.
UPDATE public.equipment_specs es
SET verified = false, updated_at = now()
FROM public.equipment_sources s
WHERE es.source_id = s.id AND s.source_key = 'show-os-curated-seed';

-- Keep extensions out of the exposed public schema.
ALTER EXTENSION pg_trgm SET SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.equipment_catalog_upsert(p jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, extensions
AS $$
DECLARE
  v_product_id uuid;
  v_manufacturer_id uuid;
  v_source_id uuid;
  v_source_enabled boolean;
  v_reuse_policy text;
  v_brand text := btrim(coalesce(p->>'brand',''));
  v_model text := btrim(coalesce(p->>'model',''));
  v_variant text := nullif(btrim(coalesce(p->>'variant','')),'');
  v_revision text := nullif(btrim(coalesce(p->>'revision','')),'');
  v_category text := upper(coalesce(p->>'category','OTHER'));
  v_key text;
  v_existing record;
  v_payload jsonb := coalesce(p->'source_payload','{}'::jsonb);
  v_source_key text := nullif(btrim(coalesce(p->>'source_key','')),'');
  v_source_record_id text := nullif(btrim(coalesce(p->>'source_record_id','')),'');
  v_source_license text := nullif(btrim(coalesce(p->>'source_license','')),'');
  v_manufacturer_url text := nullif(btrim(coalesce(p->>'manufacturer_url','')),'');
  v_source_url text := nullif(btrim(coalesce(p->>'source_url','')),'');
BEGIN
  IF v_brand = '' OR v_model = '' THEN RAISE EXCEPTION 'brand and model are required'; END IF;
  IF v_category NOT IN ('LX','SO','VIDEO','DJ','LED','CABLE','OTHER') THEN RAISE EXCEPTION 'unsupported category: %', v_category; END IF;
  IF nullif(p->>'release_year','') IS NOT NULL AND (p->>'release_year') !~ '^\d{4}$' THEN RAISE EXCEPTION 'release_year must be a four-digit year'; END IF;
  IF v_manufacturer_url IS NOT NULL AND v_manufacturer_url !~* '^https?://' THEN RAISE EXCEPTION 'manufacturer_url must be HTTP(S)'; END IF;
  IF v_source_url IS NOT NULL AND v_source_url !~* '^https?://' THEN RAISE EXCEPTION 'source_url must be HTTP(S)'; END IF;
  IF octet_length(v_payload::text) > 16384 THEN RAISE EXCEPTION 'source_payload exceeds 16 KiB'; END IF;
  IF (v_source_key IS NULL) <> (v_source_record_id IS NULL) THEN RAISE EXCEPTION 'source_key and source_record_id must be supplied together'; END IF;

  IF v_source_key IS NOT NULL THEN
    SELECT id, enabled, reuse_policy INTO v_source_id, v_source_enabled, v_reuse_policy
    FROM public.equipment_sources WHERE source_key = v_source_key FOR SHARE;
    IF v_source_id IS NULL THEN RAISE EXCEPTION 'unknown source_key: %', v_source_key; END IF;
    IF NOT v_source_enabled THEN RAISE EXCEPTION 'source is disabled: %', v_source_key; END IF;
    IF v_reuse_policy = 'review_required' THEN RAISE EXCEPTION 'source reuse policy requires review: %', v_source_key; END IF;
    IF v_reuse_policy = 'link_only' AND (v_payload <> '{}'::jsonb OR v_source_license IS NULL) THEN
      RAISE EXCEPTION 'link_only source may store identity and links only, with source_license';
    END IF;
  END IF;

  v_key := lower(regexp_replace(v_brand || '|' || v_model || '|' || coalesce(v_variant,'') || '|' || coalesce(v_revision,''), '[^a-zA-Z0-9|]+', '', 'g'));
  SELECT id, brand, model, variant, revision INTO v_existing
  FROM public.equipment_products WHERE canonical_key = v_key FOR UPDATE;
  IF FOUND AND (v_existing.brand IS DISTINCT FROM v_brand OR v_existing.model IS DISTINCT FROM v_model OR v_existing.variant IS DISTINCT FROM v_variant OR v_existing.revision IS DISTINCT FROM v_revision) THEN
    RAISE EXCEPTION 'canonical identity collision for % / %; manual merge review required', v_brand, v_model;
  END IF;

  INSERT INTO public.equipment_manufacturers(name, normalized_name, website_url)
  VALUES(v_brand, lower(regexp_replace(v_brand,'[^a-zA-Z0-9]+','','g')), v_manufacturer_url)
  ON CONFLICT(normalized_name) DO UPDATE SET website_url = coalesce(excluded.website_url, public.equipment_manufacturers.website_url)
  RETURNING id INTO v_manufacturer_id;

  INSERT INTO public.equipment_products(canonical_key, manufacturer_id, brand, model, variant, revision, category, equipment_type, product_family, release_year, country_of_origin, description, manufacturer_url, verification_status)
  VALUES(v_key, v_manufacturer_id, v_brand, v_model, v_variant, v_revision, v_category, coalesce(nullif(p->>'equipment_type',''),'Equipo'), nullif(p->>'product_family',''), nullif(p->>'release_year','')::integer, nullif(p->>'country_of_origin',''), nullif(p->>'description',''), v_manufacturer_url, 'unverified')
  ON CONFLICT(canonical_key) DO UPDATE SET manufacturer_id=excluded.manufacturer_id, category=excluded.category, equipment_type=excluded.equipment_type, product_family=coalesce(excluded.product_family, public.equipment_products.product_family), release_year=coalesce(excluded.release_year, public.equipment_products.release_year), country_of_origin=coalesce(excluded.country_of_origin, public.equipment_products.country_of_origin), description=coalesce(excluded.description, public.equipment_products.description), manufacturer_url=coalesce(excluded.manufacturer_url, public.equipment_products.manufacturer_url), updated_at=now()
  RETURNING id INTO v_product_id;

  IF v_source_key IS NOT NULL THEN
    INSERT INTO public.equipment_product_sources(product_id, source_id, source_record_id, source_url, source_license, source_payload)
    VALUES(v_product_id, v_source_id, v_source_record_id, v_source_url, v_source_license, v_payload)
    ON CONFLICT(source_id, source_record_id) DO UPDATE SET product_id=excluded.product_id, source_url=excluded.source_url, source_license=excluded.source_license, source_payload=excluded.source_payload, imported_at=now();
  END IF;
  RETURN v_product_id;
END;
$$;
REVOKE ALL ON FUNCTION public.equipment_catalog_upsert(jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.equipment_catalog_upsert(jsonb) TO service_role;
