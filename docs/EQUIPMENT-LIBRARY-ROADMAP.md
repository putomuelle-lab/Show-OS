# SHOW OS Equipment Library — roadmap

## Goal
Build a searchable library of **1,000,000+ distinct equipment models/variants** across LX, SO, video and DJ. This is a target, not a current inventory count. Do not count duplicate source records, translations, images, DMX modes or downloadable files as separate equipment.

## Data model
- `equipment_products`: canonical manufacturer + model + variant + revision identity.
- `equipment_product_sources`: source-level evidence and provenance; multiple sources may support one canonical product.
- `equipment_specs`: typed technical facts with source and verification flag.
- `equipment_profiles`: GDTF, DMX, MVR, CAD, IES and manual assets.
- `equipment_sources`: licensing, attribution, reuse policy and ingestion status.
- `equipment_import_runs`: auditable import history.

## Categories
- **LX**: moving heads, profiles, washes, beams, strobes, blinders, LED bars, consoles, nodes, dimmers, followspots, lasers and accessories.
- **SO**: line arrays, point source, subs, amps, DSP, consoles, stageboxes, microphones, RF, IEM, intercom and accessories.
- **VIDEO**: LED cabinets/modules, processors, media servers, switchers, scalers, cameras, projectors, displays, routers, converters and capture systems.
- **DJ**: players, mixers, controllers, turntables, samplers, interfaces, effects and DJ software/hardware.
- **CABLE**: cables de alimentación, vídeo, audio, iluminación, datos, RF, intercom y fibra touring; conectores de cable y chasis, adaptadores, pasamuros, distribuidores, paneles de conexión y patchbays. Incluye familias Neutrik XLR, speakON, powerCON, etherCON, BNC, RCA, jack, adaptadores DMX y paneles Bantam/TT. Los SKU o pinouts no confirmados quedan expresamente marcados como pendientes de validar.
- LED may be retained as a technical subtype in the UI, but canonical storage classifies it under VIDEO unless a dedicated LED taxonomy is agreed.

## Sources and legal gates
1. Manufacturer-owned catalogs and documentation: prefer official APIs, feeds or written permission.
2. Open Fixture Library: MIT-licensed source; preserve attribution and license notices. Its published fixture definitions are useful primarily for lighting control profiles, not a million products.
3. GDTF Lights: public read-only fixture API. Public availability is not blanket permission to republish; the importer is disabled by default until terms are confirmed.
4. Rental/AV distributor feeds: use only under a written license or partner agreement. Never infer permission from a public website or API.
5. Community submissions: require submitter provenance, moderation and a compatible license.
6. Store manufacturer image/document URLs as links by default; do not mirror copyrighted assets without permission.

## Scale strategy
- Ingest in resumable batches with source cursors, idempotent source IDs and import-run logs.
- Normalize manufacturer aliases and canonical model variants before counting.
- Keep source payloads for audit, but do not expose raw licensed payloads publicly.
- Use Postgres full-text/trigram indexes for the first million rows; benchmark before introducing a separate search service.
- Add a dedicated search service only if measured latency/throughput requires it.
- Partition or archive import logs and source snapshots, not the product table prematurely.
- Keep technical facts separate from catalog identity and mark every value with provenance and verification status.

## Current implementation status
- Database migration and an opt-in GDTF metadata importer are prepared.
- GDTF source is disabled by default pending reuse review.
- Cable starter catalogue now includes manufacturer-referenced models from Canare (L-4E6S, L-4E6, L-2T2S, L-5CFB, L-4CFB), Belden (1694A, 1505A, 1855A) and Cordial (CPM FM 234). Technical facts are limited to what the linked manufacturer pages/datasheets publish; cable lengths, connectors, fire rating, electrical capacity and max transmission distances must be recorded per exact variant before operational calculations.
- No million-record data load has happened. Current UI starter data remains a curated seed catalogue; family entries are not counted as verified exact SKUs.
- Open Fixture Library adapter, manufacturer/distributor agreements, video/DJ source feeds, moderation, and production search UI are follow-up work.


### Distribución eléctrica y fibra touring

Se incorporan referencias de racks y distribución eléctrica profesional (DAS Audio RACK-EVENT-230 y familias Contrik Power Bars, Power Strips, Power Turtles, Power Container y Power Rack Xtreme), además de sistemas Neutrik opticalCON DUO, QUAD ADVANCED, LITE, breakout, paneles, limpieza y POWERSPLIT. También se añade la caja rack MTP de 12 fibras a seis opticalCON DUO. Las familias sin SKU único quedan identificadas como familias o con SKU pendiente; no se atribuyen amperajes, protecciones ni conectividades no publicados para cada variante.


### Stageboxes, patch de audio e intercom

Se amplía el catálogo con stageboxes Dante (Yamaha Tio1608-D2, Rio3224-D3 y Allen & Heath DT168), expansores DX (DX168), stageboxes AES50 (Behringer S32 y Midas DL32), la stagebox pasiva multiformato Neutrik NA-4I4O-AES72, racks de patch Digi Rack Box de Pinanson y equipos de intercom Riedel Artist-1024 y StageLink NSA-003A/004A/006A/007A. Las fichas separan audio digital por protocolo, E/S analógicas, interfaces pasivas y matrices/intercom. Las referencias de configuración a medida y revisiones pendientes no se tratan como SKU cerrados.
