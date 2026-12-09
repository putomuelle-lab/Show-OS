# SHOW OS

Sistema operativo de gestión para operaciones y producción audiovisual.

## Estado actual
Foundation 0.1.0 — interfaz inicial navegable.

## Módulos previstos
- Dashboard
- CRM y clientes
- Empresas y contactos
- Eventos y proyectos
- Personal y departamentos
- Inventario y logística
- Incidencias
- Finanzas e informes
- Configuración y permisos

## Desarrollo local
```bash
npm install
npm run dev
```

## Compilación
```bash
npm run build
```

Los datos visibles en esta versión son demostrativos. No hay todavía autenticación, persistencia ni integraciones activas.

SHOW OS es un proyecto independiente de SHOW OS Academy.


## Universal Agent

SHOW OS includes its own Universal Agent foundation. The previous third-party web-agent gateway has been retired. The local desktop bridge is in `universal-agent/` and supports authenticated screen capture plus a restricted set of approved input actions on Windows, macOS and Linux.

The bridge binds only to `127.0.0.1`, requires `SHOWOS_AGENT_TOKEN`, and does not execute arbitrary shell commands. It is not yet remotely paired with the Cloudflare Worker and does not yet include Android/iOS clients or browser Playwright automation. See `universal-agent/README.md` and `universal-agent/PLATFORM-ROADMAP.md`.

## Biblioteca de equipamiento SHOW OS
- Taxonomía maestra y reglas de identidad: `docs/EQUIPMENT-TAXONOMY.md`.
- Catálogo curado: `src/design/showDesignCatalog.js`.
- Calidad e identidad: `src/design/equipmentCatalogQuality.js` y `scripts/audit-equipment-catalog.mjs` (auditoría DB de solo lectura).
- Taxonomía maestra y reglas de clasificación: `docs/EQUIPMENT-TAXONOMY.md`.
- Estado, fuentes, licencias y plan de crecimiento: `docs/EQUIPMENT-LIBRARY-ROADMAP.md`.
- Base de datos: migraciones `supabase/migrations/*.sql` (versiones alineadas con Supabase).
- Importadores: `scripts/import-showos-curated-seed.mjs`, `scripts/import-open-fixture-library.mjs`, `scripts/import-equipment-csv.mjs`, `scripts/import-mouser-search.mjs`, `scripts/import-gdtf-catalog.mjs` y `scripts/import-aureo-catalog.mjs`.
- Auditorías sin escritura: `npm run catalog:seed:dry-run`, `npm run catalog:ofl:dry-run`, `npm run catalog:aureo:dry-run` (muestra determinista de 250 fichas) y `npm run catalog:db-audit` (requiere secretos Supabase y revisa la base completa).
- Todas las importaciones externas empiezan en dry-run. Para escribir se exige `APPLY_IMPORT=true`, credenciales de servidor y una fuente habilitada con política de reutilización aprobada.
- Open Fixture Library: 666 perfiles DMX detectados en dry-run bajo licencia MIT; el workflow dedicado registra productos y perfiles con URLs y SHA-256, sin copiar el repositorio completo.
- Aureo: fuente hardware CC0 1.0 habilitada. Dry-run completo: 9.778 ficheros revisados, 4.192 productos únicos (SO 4.139, DJ 51, CABLE 2), 376 fabricantes. El importador excluye software, plugins e instrumentos ajenos al uso técnico. La carga no está aplicada aún. Para importación: `AUREO_FULL_IMPORT=true`, `APPLY_IMPORT=true` y secretos protegidos. Workflow: `SHOW OS · Importación Aureo CC0`.
- Para configurar ambos secretos sin mostrarlos, ejecutar `bash scripts/configure-catalog-secrets.sh` en Termux con `gh` autenticado. Después, lanzar el workflow `SHOW OS · Importación Open Fixture Library` con `apply=true`. La ejecución autorizada de prueba quedó bloqueada porque esos dos secretos no están configurados; la base conserva 0 perfiles hasta repetirla correctamente. Nunca uses la clave `service_role` en el frontend.
- No usar valores técnicos no verificados para cálculos de carga, potencia, rigging, seguridad eléctrica o dimensionamiento de producción.
- El inventario actual es un punto de partida; no representa un millón de referencias ni un catálogo comercial completamente validado.
