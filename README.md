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


## TinyFish Web Agent (separate server integration)

SHOW OS includes an Agente Web module for web search, page reading and browser automation. The TinyFish API key is used only by the dedicated Cloudflare Worker in `cloudflare/worker.js`; it is never bundled into Vite or sent to the browser.

### Deploy the gateway

1. Install Wrangler and authenticate to the Cloudflare account.
2. From the repository root, run `npx wrangler deploy --config cloudflare/wrangler.toml`.
3. Set the API key as a Worker secret: `npx wrangler secret put TINYFISH_API_KEY --config cloudflare/wrangler.toml`.
4. Generate a separate random access code and set it: `npx wrangler secret put SHOWOS_TINYFISH_ACCESS_CODE --config cloudflare/wrangler.toml`.
5. Set `ALLOWED_ORIGIN` to the exact public SHOW OS origin in `cloudflare/wrangler.toml` before deployment.
6. In SHOW OS → Agente Web, enter the Worker URL ending in `/api/tinyfish` and the access code. It is kept in session storage only.

### Routes

- `GET /api/tinyfish/health`
- `POST /api/tinyfish/search` — `{"query":"..."}`
- `POST /api/tinyfish/fetch` — `{"urls":["https://..."]}`
- `POST /api/tinyfish/automation` — `{"url":"https://...","goal":"..."}` (SSE stream)

All requests use `X-SHOWOS-ACCESS-CODE`. Search and Fetch are free under TinyFish's published allowance; browser automation is metered and consumes wallet balance. See the [TinyFish Cookbook API quick start](https://github.com/tinyfish-io/tinyfish-cookbook#the-endpoints).

## AV Design PRO

The AV Design PRO workspace is integrated into the main SHOW OS navigation and contains three independent tools:

- **LED Wall Designer PRO** — cabinet layout, approximate dimensions, pixel matrix, maximum/typical power estimates, cabinet weight, indicative circuit count and processor-capacity estimate. Supports multiple named screens (central, lateral, upper, lower or custom), independent cabinet dimensions per screen, X/Y cabinet offsets, separate or joined composition, individual screen length/height and joined bounding-envelope dimensions.
- **Truss Designer PRO** — preliminary geometric module count and installed-length estimate for a selected module length and number of lines.
- **Projector Designer PRO** — throw ratio, lens-range compatibility, image dimensions for common aspect ratios, throw distance and simplified ideal illuminance estimate.

### Project handling

Each design tool supports:
- Export the active tool to JSON and its calculation summary to CSV.
- Export and import a complete project bundle containing all three tool configurations (JSON, maximum 5 MB).
- Save and restore the latest configuration locally in the current browser/device.
- Restore reference values.

### Engineering limits

These are planning aids, not engineering approval tools. LED pixel mapping derived from pitch is approximate and must be checked against the exact cabinet specification. Circuit and processor counts use user-entered nominal assumptions and do not replace power-distribution or processor-port design. Truss calculations are geometric only: no load, deflection, stability, connection, motor, rigging or structural verification is performed. Projector illuminance is a simplified lumens-per-screen-area estimate; screen gain is not multiplied into lux because it affects perceived luminance, not incident illuminance. Estimates do not model lens shift, optical losses, blending, uniformity or ambient light. Always use manufacturer documentation and competent technical review before build or show operation.

The tools currently do not connect to NovaStar, Brompton or Colorlight hardware/software APIs and do not import manufacturer configuration files.


### Automated validation

Run `npm install`, `npm test`, and `npm run build` to validate the application. The AV design calculation helpers are covered by Node.js tests in `tests/av-design.test.js`.
