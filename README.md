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
