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


## SHOW OS Native Agent

El módulo **Agente Web** utiliza el motor propio `cloudflare/agent.js`, compartido en arquitectura con SHOW OS Academy. Ya no necesita la API Key de TinyFish para búsqueda, lectura y análisis de páginas públicas.

Endpoints del Worker:
- `GET /api/agent/health`
- `POST /api/agent/search` — `{"query":"..."}`
- `POST /api/agent/read` — `{"url":"https://..."}`
- `POST /api/agent/run` — `{"url":"https://...","goal":"..."}`

Configura como secretos del Worker:
- `SHOWOS_AGENT_ACCESS_CODE` — código privado de acceso. El Worker también acepta el nombre antiguo `SHOWOS_TINYFISH_ACCESS_CODE` durante la migración.
- `OPENAI_API_KEY` — habilita análisis y síntesis con IA.
- `OPENAI_MODEL` — opcional; modelo permitido en el proyecto.

En GitHub Actions, para desplegar el Worker desde `.github/workflows/deploy-agent-worker.yml`, configura los secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`.

La versión actual realiza búsqueda web, lectura y análisis. No inicia sesión, no rellena ni envía formularios y no realiza transacciones. La automatización interactiva de navegador queda pendiente de incorporar un runtime de navegador aislado, permisos por dominio y confirmación de acciones.


### Autonomous Browser Research (v2)

The native agent now uses Cloudflare Browser Run with Puppeteer for bounded, multi-page research. The browser visits the supplied public URL, extracts visible text and relevant same-domain documentation links (up to five pages), then produces a structured Spanish report using the Responses API. It does not submit forms, sign in, purchase, publish, or modify remote accounts.

Endpoints (all require the configured agent access code and an allowed Origin):
- `POST /api/agent/browser` — `{"url":"https://manufacturer.example/support","goal":"Find official manuals and technical specifications"}`
- `GET /api/agent/tasks` — list the latest 50 persisted missions.
- `GET /api/agent/tasks/{taskId}` — retrieve a mission, status, event log and result.

Mission history is stored in a SQLite-backed Cloudflare Durable Object (`AgentTaskStore`). Browser automation uses the `BROWSER` Browser Run binding. The worker deployment workflow installs `@cloudflare/puppeteer`, validates the bundle, deploys and runs a public endpoint smoke test.

The current browser research run is bounded to five pages and is executed synchronously in one request; mission state and result are persisted, but automatic recovery/retry of an interrupted browser session is not yet implemented. Browser sessions are closed at the end of each run. Human approval remains mandatory before any future state-changing browser actions.
