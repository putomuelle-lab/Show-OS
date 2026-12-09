-- SHOW OS Equipment Library v8: cover foreign-key joins for catalogue and import audit tables.
CREATE INDEX IF NOT EXISTS equipment_import_runs_source_id_idx ON public.equipment_import_runs(source_id);
CREATE INDEX IF NOT EXISTS equipment_products_manufacturer_id_idx ON public.equipment_products(manufacturer_id);
CREATE INDEX IF NOT EXISTS equipment_profiles_product_id_idx ON public.equipment_profiles(product_id);
CREATE INDEX IF NOT EXISTS equipment_specs_source_id_idx ON public.equipment_specs(source_id);
