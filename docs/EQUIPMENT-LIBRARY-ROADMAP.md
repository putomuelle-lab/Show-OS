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
- Database migration `equipment_catalog_v1` is applied to the live Supabase project; all seven equipment tables have RLS enabled.
- The 190-record curated starter catalogue is imported into Supabase with 190 provenance links and 290 structured technical specification values. All 190 canonical identities are unique. The import is recorded as a completed audited run.
- GDTF source is disabled by default pending reuse review.
- Cable starter catalogue now includes manufacturer-referenced models from Canare (L-4E6S, L-4E6, L-2T2S, L-5CFB, L-4CFB), Belden (1694A, 1505A, 1855A) and Cordial (CPM FM 234). Technical facts are limited to what the linked manufacturer pages/datasheets publish; cable lengths, connectors, fire rating, electrical capacity and max transmission distances must be recorded per exact variant before operational calculations.
- No million-record data load has happened. The current 190 entries are a curated starter catalogue, not 190 fully verified exact manufacturer SKUs; notably, many of the 124 cable-category entries are technical families/placeholders awaiting exact manufacturer and variant validation.
- SHOW DESIGN 3D PRO now reads the remote product page and retrieves structured specifications from `equipment_specs`; local demonstration fallback remains available when Supabase is not configured.
- CI branch filters include feature branches; GitHub Actions runs #74/#75 passed all 7 tests and the Vite production build.
- Open Fixture Library adapter, manufacturer/distributor agreements, video/DJ source feeds, moderation, and further normalization are follow-up work.


### Distribución eléctrica y fibra touring

Se incorporan referencias de racks y distribución eléctrica profesional (DAS Audio RACK-EVENT-230 y familias Contrik Power Bars, Power Strips, Power Turtles, Power Container y Power Rack Xtreme), además de sistemas Neutrik opticalCON DUO, QUAD ADVANCED, LITE, breakout, paneles, limpieza y POWERSPLIT. También se añade la caja rack MTP de 12 fibras a seis opticalCON DUO. Las familias sin SKU único quedan identificadas como familias o con SKU pendiente; no se atribuyen amperajes, protecciones ni conectividades no publicados para cada variante.


### Stageboxes, patch de audio e intercom

Se amplía el catálogo con stageboxes Dante (Yamaha Tio1608-D2, Rio3224-D3 y Allen & Heath DT168), expansores DX (DX168), stageboxes AES50 (Behringer S32 y Midas DL32), la stagebox pasiva multiformato Neutrik NA-4I4O-AES72, racks de patch Digi Rack Box de Pinanson y equipos de intercom Riedel Artist-1024 y StageLink NSA-003A/004A/006A/007A. Las fichas separan audio digital por protocolo, E/S analógicas, interfaces pasivas y matrices/intercom. Las referencias de configuración a medida y revisiones pendientes no se tratan como SKU cerrados.


## Bulk ingestion pipeline (implementation)
- `scripts/import-equipment-csv.mjs` accepts supplier/manufacturer CSV exports using canonical headers, validates required identity fields, categories, years and HTTP(S) URLs, and rejects duplicate source IDs within a file.
- It runs in **dry-run** mode by default. Writes require `APPLY_IMPORT=true`, Supabase credentials, an applied catalog migration, and an enabled source row whose reuse policy is `open`, `attribution` or `licensed`. `review_required` and `link_only` sources are blocked.
- Every accepted row is upserted through `equipment_catalog_upsert`; each import gets an audit row in `equipment_import_runs`. Importing the same source ID again is idempotent at the source-record layer.
- CSV feed permission, allowed storage fields, attribution, image/document handling and retention must be reviewed per supplier before enabling the source. Never upload an unrestricted scrape or a supplier's full catalog merely because it can be downloaded.
- Candidate scale source: Mouser Search API advertises more than 8 million electronic-component listings, up to 50 results per call, 30 calls/minute and 1,000 calls/day. This is a potential component/connector/electronics source, not 8 million SHOW OS stage-production equipment items. It requires a Mouser account, API approval/key and review of its API terms; no key is stored in this repository. API integration is not yet activated.
- AV-iQ offers product-data API/flat-file services for integrators and resellers under commercial access arrangements; it is a candidate for pro-AV products after obtaining a data agreement. Open Fixture Library is a much smaller fixture-profile dataset and is licensed MIT with attribution; count profiles separately from physical product SKUs.


## Production database checkpoint — 2026-12-09
- Applied Supabase migration `equipment_catalog_v1` to project `Show os` (`lxcfpuwmfheyauluotsv`, region `eu-central-1`).
- Verified migration history and all seven equipment tables with RLS enabled: manufacturers, sources, products, product_sources, specs, profiles and import_runs.
- Registered four source rows. Mouser and generic licensed CSV remain disabled with `review_required`; no provider key or data-feed permission has been supplied.
- Transactional smoke test invoked `equipment_catalog_upsert` and rolled back the fixture; production product count remains **0**, source count 4, import runs 0.
- Supabase issue scan reported a warning that `pg_trgm` is installed in `public`; follow-up hardening should move it to a dedicated extensions schema after confirming dependencies. Leaked-password protection is also disabled (pre-existing Auth setting).
- Seed import verified: **190 products**, **190 source links**, **290 technical specification values**, **190 unique canonical keys**, one completed import run; 0 skipped. The v6 taxonomy audit now classifies the 190 curated records as 69 models/variants, 106 generic families and 15 components. Family and component records are not counted as exact commercial SKUs. No technical value is currently marked verified (`verified=false`) pending per-field review.
- Category totals: CABLE 124, SO 26, LED 11, LX 10, OTHER 10, VIDEO 5, DJ 4. CABLE includes generalized families, not all exact commercial SKUs; do not treat the raw record count as a count of fully validated equipment variants.
- SHOW DESIGN 3D PRO fetches technical fields from `equipment_specs` for the currently displayed page. The importer for external feeds is still dry-run by default; GDTF Lights, Mouser and licensed CSV feed ingestion remain disabled pending rights review/permissions.
- Supabase warning remains: `pg_trgm` is installed in `public`; move it to a dedicated extensions schema after confirming dependencies. Leaked-password protection is disabled in Auth (pre-existing setting).
- No production frontend deployment, PR merge, or external feed activation has occurred.

- GitHub Actions runs #74/#75: `npm test` (7/7) and `npm run build` completed successfully.


## Catalog hardening and fixture profiles — 2026-12-09
- Migration v2 hardens the upsert function: it rejects disabled or review-required sources, enforces the link-only source restrictions, validates HTTP(S) links and payload size, detects canonical-key collisions, and moves `pg_trgm` to the `extensions` schema.
- Migration v3 adds `record_kind` (`model`, `variant`, `family`, `accessory`, `component`) and a transactional batch RPC capped at 250 records. CSV, Mouser, GDTF and curated seed importers use bounded batches and auditable run counters.
- Migration v4 records the MIT attribution terms for Open Fixture Library (OFL), enables its source with `attribution`, and adds source identity to profile records. Migration v5 adds the unique index required for idempotent profile upserts. Migration v6 reclassifies generic/equivalent cable and equipment families separately from exact connector/adapter components; current split is 69 models/variants, 106 families and 15 components.
- The OFL dry-run completed successfully against immutable upstream commit `68c0d30dc01adf4897a7a7bfbffbb5547d5af974`: **666 fixture JSON files**, 666 unique source paths, 666 unique product identities, 0 skipped, 0 duplicate identities. The importer now pins this commit by default; updates require an explicit `OFL_REF` change. Each import creates an LX product identity and a linked DMX profile URL + SHA-256 checksum; the source JSON remains hosted by OFL and is not mirrored.
- `scripts/import-open-fixture-library.mjs` is dry-run by default. The dedicated GitHub Actions workflow validates it on push. Database writes require a manual `workflow_dispatch` run with `apply=true` or the explicit `[apply-ofl]` approval-marker commit, plus protected `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets. The one-time authorized attempt was blocked because both secrets were absent; no OFL rows were written. It never uses a client-side secret.
- The official OFL repository carries the MIT License; preserve its copyright and license notice. Source: https://github.com/OpenLightingProject/open-fixture-library/blob/master/LICENSE.
- The curated seed is still a starter set, not the million-record target. The OFL set is a lighting-control fixture/profile dataset, not 666 unrelated AV product SKUs.
- Current production profile count remains zero: the OFL validation passed, but the write job failed its credential preflight because `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are not configured in GitHub Actions. Configure both secrets and rerun the workflow manually with `apply=true`. A successful dry-run is not a completed import.


## Aureo CC0 hardware source — 2026-12-09
- Registered source: `aureo-open-catalog`, CC0 1.0 Universal, enabled with `open` reuse policy. The upstream data repository explicitly separates its code license (MIT) from data license (CC0); SHOW OS uses only the CC0 hardware YAML files.
- Upstream snapshot pinned to `1810d95cd65875ffa080583fbb275e2bbd1c2d53`. The repository tree contains **9,778 hardware YAML files**. The importer selects only live sound, DJ and cable categories; software, plugins and unrelated instruments are excluded.
- Full dry-run over all 9,778 hardware YAML files completed: **4,213 matching records, 4,192 unique products, 21 duplicate identities, 376 manufacturers**. Mapped categories: SO 4,139, DJ 51, CABLE 2. This was read-only; none of these records has been imported into Supabase yet.
- CI dry-run samples 250 files deterministically across the hardware tree. Full dry-run and import require `AUREO_FULL_IMPORT=true`; database writes additionally require manual workflow dispatch with `apply=true` and protected Supabase secrets. Normal pushes can never write to the database.
- Each imported record keeps CC0 source attribution, upstream file path, immutable source URL and structured source payload. Audio I/O and text specifications are stored as unverified, source-linked fields; they are not certified manufacturer specifications.
- Source references: https://github.com/existential-engineering/catalog and https://github.com/existential-engineering/catalog/blob/main/data/LICENSE.

### One-time secret setup
The repository connection cannot create GitHub Actions secrets. On the user's Termux device, run `bash scripts/configure-catalog-secrets.sh` after authenticating GitHub CLI with repository Actions/Secrets permission. The script prompts for the Supabase project URL and service-role key with hidden input, pipes each directly to `gh secret set`, and unsets shell variables. Never paste the service-role key into chat, commit it, or add it to frontend environment variables.

### Migration reproducibility check
All 13 equipment-related migration files are named with the exact versions recorded by Supabase. A comparison of the repository migration directory against `supabase_migrations.schema_migrations` returned **0 missing files and 0 unapplied files**. This prevents a fresh environment from replaying duplicate migrations under different version numbers.


## Live database quality audit — 2026-12-09
- Products: 190; unique canonical keys: 190; products without a provenance link: 0; duplicate canonical keys: 0.
- Source links without a product: 0; orphan fixture profiles: 0; profiles without SHA-256: 0 (there are currently no profiles).
- Technical values: 290; verified: 0; verified values without evidence: 0.
- Verified products without evidence: 0. Generic families without a direct manufacturer URL: 75; these remain family records and are not treated as exact commercial SKUs.
