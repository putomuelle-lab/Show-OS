-- SHOW OS · Equipment verification batch 001
-- Evidence-only: link to official manufacturer documentation; do not redistribute source content.
-- This migration does not mark individual spec rows as verified. It marks product records
-- as source_checked only after an official product page or official technical document was reviewed.

insert into public.equipment_sources
  (source_key,name,base_url,source_type,license_name,license_url,reuse_policy,enabled,notes)
values
  ('manufacturer-novastar','NovaStar official product documentation','https://www.novastar.tech/','manufacturer_primary','Manufacturer-owned documentation; reference links only',null,'link_only',true,'Official product pages and technical PDFs. Do not copy manuals, images or proprietary content.'),
  ('manufacturer-analogway','Analog Way official product documentation','https://www.analogway.com/','manufacturer_primary','Manufacturer-owned documentation; reference links only',null,'link_only',true,'Official product pages and downloads. Do not copy manuals, images or proprietary content.'),
  ('manufacturer-barco','Barco official product documentation','https://www.barco.com/','manufacturer_primary','Manufacturer-owned documentation; reference links only',null,'link_only',true,'Official product and support pages. Do not copy manuals, images or proprietary content.'),
  ('manufacturer-pixera','PIXERA / AV Stumpfl official documentation','https://pixera.one/','manufacturer_primary','Manufacturer-owned documentation; reference links only',null,'link_only',true,'Official PIXERA product and technical support pages. Do not copy manuals, images or proprietary content.'),
  ('manufacturer-allen-heath','Allen & Heath official product documentation','https://www.allen-heath.com/','manufacturer_primary','Manufacturer-owned documentation; reference links only',null,'link_only',true,'Official product pages and datasheets. Do not copy manuals, images or proprietary content.'),
  ('manufacturer-avolites','Avolites official product documentation','https://www.avolites.com/','manufacturer_primary','Manufacturer-owned documentation; reference links only',null,'link_only',true,'Official product pages and datasheets. Do not copy manuals, images or proprietary content.')
on conflict (source_key) do update set
  name=excluded.name,base_url=excluded.base_url,source_type=excluded.source_type,
  license_name=excluded.license_name,license_url=excluded.license_url,
  reuse_policy=excluded.reuse_policy,enabled=excluded.enabled,notes=excluded.notes;

-- NovaStar H9: official H-Series comparison includes model-specific capacity/configuration rows.
insert into public.equipment_product_sources
  (product_id,source_id,source_record_id,source_url,source_license,source_payload)
select p.id,s.id,'official:novastar:h9',
  'https://www.novastar.tech/product/detail.html?catid=3&id=39',
  'Link-only reference; manufacturer content remains copyrighted',
  jsonb_build_object('evidence_type','official_manufacturer_product_page','checked_on','2026-12-09','summary','H-Series comparison lists H9 rack size, loading capacity by output-card configuration, max output cards, layers and control interfaces. Values are configuration dependent.')
from public.equipment_products p cross join public.equipment_sources s
where p.id='539d5ef4-a38f-4492-b4ba-54089a45ed85' and s.source_key='manufacturer-novastar'
on conflict (source_id,source_record_id) do update set source_url=excluded.source_url,source_payload=excluded.source_payload;

-- NovaStar MCTRL4K: official product page and manufacturer-hosted specification PDF.
insert into public.equipment_product_sources
  (product_id,source_id,source_record_id,source_url,source_license,source_payload)
select p.id,s.id,'official:novastar:mctrl4k',
  'https://www.novastar.tech/product/detail.html?catid=2&id=24',
  'Link-only reference; manufacturer content remains copyrighted',
  jsonb_build_object('evidence_type','official_manufacturer_product_page','checked_on','2026-12-09','summary','MCTRL4K official product page; manufacturer specification PDF lists up to 4096x2160@60Hz, custom output dimensions and input/output connectors.')
from public.equipment_products p cross join public.equipment_sources s
where p.id='2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a' and s.source_key='manufacturer-novastar'
on conflict (source_id,source_record_id) do update set source_url=excluded.source_url,source_payload=excluded.source_payload;

-- NovaStar VX1000: official comparison page with model-specific loading capacity and connectors.
insert into public.equipment_product_sources
  (product_id,source_id,source_record_id,source_url,source_license,source_payload)
select p.id,s.id,'official:novastar:vx1000',
  'https://www.novastar.tech/product/detail.html?catid=3&id=35',
  'Link-only reference; manufacturer content remains copyrighted',
  jsonb_build_object('evidence_type','official_manufacturer_product_page','checked_on','2026-12-09','summary','VX400/VX600/VX1000 comparison identifies VX1000 loading capacity, dimensions, layers and input/output connector configuration.')
from public.equipment_products p cross join public.equipment_sources s
where p.id='a0dacffc-5a3d-48b6-a304-da9fb394e1b9' and s.source_key='manufacturer-novastar'
on conflict (source_id,source_record_id) do update set source_url=excluded.source_url,source_payload=excluded.source_payload;

-- Analog Way Aquilon C+: official product page and configurable I/O specifications.
insert into public.equipment_product_sources
  (product_id,source_id,source_record_id,source_url,source_license,source_payload)
select p.id,s.id,'official:analogway:aquilon-c-plus',
  'https://www.analogway.com/products/aquilon-cplus',
  'Link-only reference; manufacturer content remains copyrighted',
  jsonb_build_object('evidence_type','official_manufacturer_product_page','checked_on','2026-12-09','summary','Official Aquilon C+ page lists modular 5RU chassis, up to 24 4K60p inputs, up to 20 4K60p outputs, up to 12 mixing layers and up to 120 MP throughput; exact I/O depends on installed cards.')
from public.equipment_products p cross join public.equipment_sources s
where p.id='8c794681-0f31-4b94-ac7f-088112375749' and s.source_key='manufacturer-analogway'
on conflict (source_id,source_record_id) do update set source_url=excluded.source_url,source_payload=excluded.source_payload;

-- Barco E2 Gen 2: official product page and support/documentation page.
insert into public.equipment_product_sources
  (product_id,source_id,source_record_id,source_url,source_license,source_payload)
select p.id,s.id,'official:barco:e2-gen-2',
  'https://www.barco.com/es/product/e2-gen-2',
  'Link-only reference; manufacturer content remains copyrighted',
  jsonb_build_object('evidence_type','official_manufacturer_product_page','checked_on','2026-12-09','summary','Official E2 Gen 2 page lists up to 40 inputs, 18 outputs and configurable 4K input/output capacity; configuration depends on installed Event Master cards.')
from public.equipment_products p cross join public.equipment_sources s
where p.id='91e95b59-694d-4792-a9cb-f60f6088206a' and s.source_key='manufacturer-barco'
on conflict (source_id,source_record_id) do update set source_url=excluded.source_url,source_payload=excluded.source_payload;

-- PIXERA four Gen2: official PIXERA technical documentation distinguishes Dual and Quad variants.
insert into public.equipment_product_sources
  (product_id,source_id,source_record_id,source_url,source_license,source_payload)
select p.id,s.id,'official:pixera:four-gen2',
  'https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications',
  'Link-only reference; manufacturer content remains copyrighted',
  jsonb_build_object('evidence_type','official_manufacturer_technical_document','checked_on','2026-12-09','summary','Official technical page lists PIXERA four Gen2 Dual and Quad variants; CPU, outputs, storage, power and dimensions are variant/configuration dependent.')
from public.equipment_products p cross join public.equipment_sources s
where p.id='b1498f65-621f-4505-9681-b329d6049deb' and s.source_key='manufacturer-pixera'
on conflict (source_id,source_record_id) do update set source_url=excluded.source_url,source_payload=excluded.source_payload;

-- Allen & Heath DT168: official product page.
insert into public.equipment_product_sources
  (product_id,source_id,source_record_id,source_url,source_license,source_payload)
select p.id,s.id,'official:allen-heath:dt168',
  'https://www.allen-heath.com/hardware/everything-i-o/dt168/',
  'Link-only reference; manufacturer content remains copyrighted',
  jsonb_build_object('evidence_type','official_manufacturer_product_page','checked_on','2026-12-09','summary','Official page confirms 16 mic preamps, 8 balanced XLR line outputs, Dante 48/96kHz and supported system compatibility.')
from public.equipment_products p cross join public.equipment_sources s
where p.id='251b8481-3375-4678-86ea-8be169380690' and s.source_key='manufacturer-allen-heath'
on conflict (source_id,source_record_id) do update set source_url=excluded.source_url,source_payload=excluded.source_payload;

-- Allen & Heath DX168: official product page.
insert into public.equipment_product_sources
  (product_id,source_id,source_record_id,source_url,source_license,source_payload)
select p.id,s.id,'official:allen-heath:dx168',
  'https://www.allen-heath.com/hardware/everything-i-o/dx168/',
  'Link-only reference; manufacturer content remains copyrighted',
  jsonb_build_object('evidence_type','official_manufacturer_product_page','checked_on','2026-12-09','summary','Official page confirms 16 mic preamps, 8 balanced XLR line outputs, 96kHz operation and DX connection/compatibility.')
from public.equipment_products p cross join public.equipment_sources s
where p.id='3e804301-ac76-4b21-b094-b0a3db50df32' and s.source_key='manufacturer-allen-heath'
on conflict (source_id,source_record_id) do update set source_url=excluded.source_url,source_payload=excluded.source_payload;

-- Avolites Tiger Touch II: official product page and datasheet.
insert into public.equipment_product_sources
  (product_id,source_id,source_record_id,source_url,source_license,source_payload)
select p.id,s.id,'official:avolites:tiger-touch-ii',
  'https://www.avolites.com/product/tiger-touch-ii/',
  'Link-only reference; manufacturer content remains copyrighted',
  jsonb_build_object('evidence_type','official_manufacturer_product_page','checked_on','2026-12-09','summary','Official page and datasheet list playback controls, 15.6-inch touchscreen, integrated UPS, MIDI/timecode and DMX/Art-Net/sACN capabilities.')
from public.equipment_products p cross join public.equipment_sources s
where p.id='60c47195-4aa6-447d-9313-0c360d6596f4' and s.source_key='manufacturer-avolites'
on conflict (source_id,source_record_id) do update set source_url=excluded.source_url,source_payload=excluded.source_payload;

-- Mark product-level evidence as reviewed, not manufacturer-certified. Individual specs remain unverified.
update public.equipment_products
set manufacturer_url='https://www.novastar.tech/product/detail.html?catid=3&id=39',
    verification_status=case when verification_status='unverified' then 'source_checked' else verification_status end,
    verification_evidence_url='https://www.novastar.tech/product/detail.html?catid=3&id=39',
    verification_notes='Official NovaStar H-Series product comparison reviewed. H9 capacities vary by sending/output-card configuration; individual spec rows remain unverified.',
    last_verified_at=now()
where id='539d5ef4-a38f-4492-b4ba-54089a45ed85';

update public.equipment_products
set manufacturer_url='https://www.novastar.tech/product/detail.html?catid=2&id=24',
    verification_status=case when verification_status='unverified' then 'source_checked' else verification_status end,
    verification_evidence_url='https://www.novastar.tech/product/detail.html?catid=2&id=24',
    verification_notes='Official NovaStar MCTRL4K product page and manufacturer-hosted specification PDF reviewed; connector-specific capacity limits must be retained.',
    last_verified_at=now()
where id='2e51dbc2-89ac-4e3d-b6b5-b7731f80f91a';

update public.equipment_products
set manufacturer_url='https://www.novastar.tech/product/detail.html?catid=3&id=35',
    verification_status=case when verification_status='unverified' then 'source_checked' else verification_status end,
    verification_evidence_url='https://www.novastar.tech/product/detail.html?catid=3&id=35',
    verification_notes='Official NovaStar VX-series comparison reviewed; VX1000-specific limits must not be conflated with VX400/VX600.',
    last_verified_at=now()
where id='a0dacffc-5a3d-48b6-a304-da9fb394e1b9';

update public.equipment_products
set verification_status=case when verification_status='unverified' then 'source_checked' else verification_status end,
    verification_evidence_url='https://www.analogway.com/products/aquilon-cplus',
    verification_notes='Official Aquilon C+ product page reviewed; modular I/O and throughput depend on installed cards/configuration.',
    last_verified_at=now()
where id='8c794681-0f31-4b94-ac7f-088112375749';

update public.equipment_products
set verification_status=case when verification_status='unverified' then 'source_checked' else verification_status end,
    verification_evidence_url='https://www.barco.com/es/product/e2-gen-2',
    verification_notes='Official Barco E2 Gen 2 product page reviewed; exact I/O depends on installed Event Master cards.',
    last_verified_at=now()
where id='91e95b59-694d-4792-a9cb-f60f6088206a';

update public.equipment_products
set manufacturer_url='https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications',
    verification_status=case when verification_status='unverified' then 'source_checked' else verification_status end,
    verification_evidence_url='https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications',
    verification_notes='Official PIXERA four Gen2 technical documentation reviewed; Dual/Quad variants and hardware configuration must be distinguished.',
    last_verified_at=now()
where id='b1498f65-621f-4505-9681-b329d6049deb';

update public.equipment_products
set manufacturer_url='https://www.allen-heath.com/hardware/everything-i-o/dt168/',
    verification_status=case when verification_status='unverified' then 'source_checked' else verification_status end,
    verification_evidence_url='https://www.allen-heath.com/hardware/everything-i-o/dt168/',
    verification_notes='Official Allen & Heath DT168 product page reviewed; confirm mixer/Dante card and firmware compatibility for each deployment.',
    last_verified_at=now()
where id='251b8481-3375-4678-86ea-8be169380690';

update public.equipment_products
set manufacturer_url='https://www.allen-heath.com/hardware/everything-i-o/dx168/',
    verification_status=case when verification_status='unverified' then 'source_checked' else verification_status end,
    verification_evidence_url='https://www.allen-heath.com/hardware/everything-i-o/dx168/',
    verification_notes='Official Allen & Heath DX168 product page reviewed; compatibility is limited to supported DX systems and firmware.',
    last_verified_at=now()
where id='3e804301-ac76-4b21-b094-b0a3db50df32';

update public.equipment_products
set manufacturer_url='https://www.avolites.com/product/tiger-touch-ii/',
    verification_status=case when verification_status='unverified' then 'source_checked' else verification_status end,
    verification_evidence_url='https://www.avolites.com/product/tiger-touch-ii/',
    verification_notes='Official Avolites Tiger Touch II product page and datasheet reviewed; DMX universe capacity and Titan software version must be checked against console hardware/firmware.',
    last_verified_at=now()
where id='60c47195-4aa6-447d-9313-0c360d6596f4';
