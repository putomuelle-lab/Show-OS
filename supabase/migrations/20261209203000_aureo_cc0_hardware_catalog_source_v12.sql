-- SHOW OS Equipment Library v12: CC0 open hardware source for live sound, DJ and cable gear.
INSERT INTO public.equipment_sources
  (source_key,name,base_url,source_type,license_name,license_url,reuse_policy,enabled,notes)
VALUES
  ('aureo-open-catalog','Aureo Open Hardware Catalog','https://github.com/existential-engineering/catalog','open_dataset','CC0 1.0 Universal','https://creativecommons.org/publicdomain/zero/1.0/','open',true,
   'CC0 hardware YAML dataset. SHOW OS importer selects only live sound, DJ and cable categories; excludes software, plugins and unrelated instruments. Snapshot pinned in importer. Preserve source attribution and provenance even though CC0 does not require attribution.')
ON CONFLICT (source_key) DO UPDATE SET
  name=EXCLUDED.name,base_url=EXCLUDED.base_url,source_type=EXCLUDED.source_type,
  license_name=EXCLUDED.license_name,license_url=EXCLUDED.license_url,
  reuse_policy=EXCLUDED.reuse_policy,enabled=true,notes=EXCLUDED.notes;
