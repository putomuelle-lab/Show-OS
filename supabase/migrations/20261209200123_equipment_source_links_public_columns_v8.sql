-- SHOW OS Equipment Library v8: expose provenance links without exposing source payloads.
DROP POLICY IF EXISTS equipment_product_sources_public_read ON public.equipment_product_sources;
CREATE POLICY equipment_product_sources_public_read
ON public.equipment_product_sources
FOR SELECT
TO anon, authenticated
USING (true);

REVOKE ALL ON TABLE public.equipment_product_sources FROM anon, authenticated;
GRANT SELECT (product_id, source_url, source_license, imported_at)
ON TABLE public.equipment_product_sources
TO anon, authenticated;
