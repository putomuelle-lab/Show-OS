# Equipment verification batch 001

Status: **prepared for staging; not applied to the connected Supabase project**.

This batch adds official manufacturer references for nine existing catalogue products. Migration `20261210003000` changes product-level status only to `source_checked`. Follow-on migration `20261210003500` checks 53 individual specification rows against the same official evidence (20 existing rows updated, 33 added). Neither migration claims manufacturer certification or universal firmware compatibility.

## Evidence register

| Product | Official evidence | Reviewed facts / constraints |
|---|---|---|
| NovaStar H9 | https://www.novastar.tech/product/detail.html?catid=3&id=39 | H-Series comparison includes H9. Loading capacity, maximum output cards and layer count depend on the H9 output-card configuration and enhanced variant. |
| NovaStar MCTRL4K | https://www.novastar.tech/product/detail.html?catid=2&id=24 | Official product page plus manufacturer-hosted specification PDF. The published 4096×2160@60Hz and pixel-capacity figures depend on input connector and configuration. |
| NovaStar VX1000 | https://www.novastar.tech/product/detail.html?catid=3&id=35 | VX400/VX600/VX1000 comparison. Do not copy capacity or connector counts from adjacent models. |
| Analog Way Aquilon C+ | https://www.analogway.com/products/aquilon-cplus | Modular 5RU platform. Up to 24 4K60p inputs, 20 4K60p outputs and 12 mixing layers are maximum configurable values, not a guarantee for every installed card set. |
| Barco E2 Gen 2 | https://www.barco.com/es/product/e2-gen-2 | Official product page lists up to 40 inputs and 18 outputs; actual 4K I/O depends on installed Event Master cards. |
| PIXERA four Gen2 | https://help.pixera.one/en_US/pixera-server-specifications/pixera-four-gen2-basic-technical-specifications | Official technical page distinguishes Dual and Quad variants. CPU, outputs, storage, power and dimensions are variant/configuration dependent. |
| Allen & Heath DT168 | https://www.allen-heath.com/hardware/everything-i-o/dt168/ | 16 mic preamps, 8 balanced XLR line outputs, Dante 48/96kHz. Mixer, Dante card and firmware compatibility must be checked for deployment. |
| Allen & Heath DX168 | https://www.allen-heath.com/hardware/everything-i-o/dx168/ | 16 mic preamps, 8 balanced XLR line outputs and 96kHz DX expansion. Compatibility is limited to supported DX systems and firmware. |
| Avolites Tiger Touch II | https://www.avolites.com/product/tiger-touch-ii/ | Official product page and datasheet cover playback controls, 15.6-inch touchscreen, integrated UPS, MIDI/timecode and DMX/Art-Net/sACN. Confirm console hardware revision and Titan version before relying on universe limits. |

## What the product evidence migration does

- Registers six manufacturer-primary evidence sources with link-only reuse policy.
- Adds one product-source provenance record per product.
- Corrects generic manufacturer home-page URLs to exact product/technical pages.
- Sets product status to `source_checked` only when the current status is `unverified`.
- Stores evidence URL, review note and review timestamp.
- Does not copy manufacturer manuals, images, product descriptions or proprietary datasets.

## What the specification evidence migration does

- Updates 20 existing specification rows that match the official product documentation.
- Adds 33 additional specification rows for exact model-specific values not previously structured.
- Marks only these 53 rows `verified=true` with `verification_status='source_checked'`, evidence URL and review timestamp.
- Leaves all other specification rows `unverified`; it does not set `manufacturer_verified`.

## Release gate

1. Apply all prerequisite equipment schema migrations in a staging project.
2. Apply both batch migrations in staging, in timestamp order.
3. Confirm exactly nine target products have official source records and product-level `source_checked` status.
4. Confirm exactly 53 targeted spec rows are `source_checked` and all non-target rows retain their prior verification status.
5. Check every evidence URL and model/variant match.
6. Only then consider promoting the migration to production with backup and rollback.

The live database snapshot inspected before this batch contained 190 products, 61 manufacturers, 290 specification rows and 190 provenance links; all 190 products were then `unverified`. After both migrations are applied, the expected product-level split is nine `source_checked` and 181 still `unverified`, with zero manufacturer-verified products. The spec table is expected to contain 323 rows: 53 `source_checked` and 270 still `unverified`.
