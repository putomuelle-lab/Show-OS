-- SHOW OS Equipment Library v7: a connector family is not an exact commercial SKU.
UPDATE public.equipment_products p
SET record_kind='family', updated_at=now()
FROM public.equipment_product_sources ps
JOIN public.equipment_sources s ON s.id=ps.source_id
WHERE ps.product_id=p.id
  AND s.source_key='show-os-curated-seed'
  AND ps.source_record_id='cable-audio-speakon';
