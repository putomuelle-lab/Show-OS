-- SHOW OS Equipment Library v6: distinguish generic families from exact SKUs/components.
UPDATE public.equipment_products p
SET record_kind='family', updated_at=now()
FROM public.equipment_product_sources ps
JOIN public.equipment_sources s ON s.id=ps.source_id
WHERE ps.product_id=p.id
  AND s.source_key='show-os-curated-seed'
  AND p.record_kind='model'
  AND (
    p.brand ILIKE '%equivalente%'
    OR p.brand ILIKE 'genérico'
    OR p.brand IN ('Cable eléctrico','CEE / IEC 60309','Cat / equivalente')
    OR p.model ILIKE '%(familia)%'
  );

UPDATE public.equipment_products p
SET record_kind='component', updated_at=now()
FROM public.equipment_product_sources ps
JOIN public.equipment_sources s ON s.id=ps.source_id
WHERE ps.product_id=p.id
  AND s.source_key='show-os-curated-seed'
  AND p.record_kind='model'
  AND (
    p.equipment_type ILIKE 'conector%'
    OR p.equipment_type ILIKE 'adaptador%'
    OR p.equipment_type ILIKE 'patch panel%'
  );
