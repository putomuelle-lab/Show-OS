# Isolated read-only browser worker and service

## Capability
Read-only public documentation/research with bounded page text. No clicks, form submissions, uploads, downloads, credentials, or arbitrary script tool. Downloads and service workers are disabled.

## Install in the isolated runtime
Node.js 22+ is required for built-in SQLite.
```sh
npm install playwright
npx playwright install chromium
```

Set environment variables:
- Optional `SHOWOS_OLLAMA_MODEL` to enable local AI planning (for example a model already installed in Ollama); optional `SHOWOS_OLLAMA_URL` defaults to `http://127.0.0.1:11434`. The planner refuses remote model endpoints.
- Optional `SHOWOS_SUPABASE_URL` and `SHOWOS_SUPABASE_ANON_KEY` to register the read-only operational data tool. Never configure a service-role key.
- `SHOWOS_BROWSER_TOKEN`: random secret, at least 32 characters.
- `SHOWOS_BROWSER_ALLOWED_HOSTS`: comma-separated exact hostnames or deliberate `*.example.org` entries.
- `SHOWOS_BROWSER_ALLOWED_ORIGINS`: exact browser UI origins, e.g. `https://academy.example.org`; never use wildcard origins.
- Optional `SHOWOS_AGENT_DB` (defaults to `./data/showos-agent.sqlite`), `SHOWOS_BROWSER_HOST` (defaults to `127.0.0.1`), `SHOWOS_BROWSER_PORT` (defaults to `8789`).

Run:
```sh
node native-agent/browser/browser-service.mjs
```

Requests:
- `GET /health` (unauthenticated liveness only)
- `GET /v1/health` (master-token authenticated agent health for native clients)
- `GET /v1/capabilities` (master-token authenticated tool/automation discovery)
- `POST /v1/plan` (master token or paired `browser:read` token; requires optional local Ollama)
- `POST /v1/execute-plan` (master token or paired `browser:read` token; paired tokens can run `browser.read` and, when configured and accompanied by the active Supabase JWT, `supabase.read`)
- `POST /v1/read` with `Authorization: Bearer <token>`, JSON `{"url":"https://docs.example.org/manual"}`, and an exact allowed Origin when called from a browser UI.

Successful reads are executed via the shared task runtime and persisted to SQLite as task and audit events. The database does not store credentials.

## Persistent scheduled research

When the service uses the SQLite store, it starts the interval scheduler with the service lifecycle. The scheduler currently exposes only the registered `browser.read` tool. Intervals are bounded from 60 seconds to 30 days. Each due window has an idempotency key. Only low-risk read tasks run unattended; medium/high/critical tools remain approval-pending if added in future.

Master-token-only endpoints (paired browser tokens cannot administer schedules):
- `GET /v1/automations`
- `POST /v1/automations` with `{ "id":"daily-docs", "goal":"Read public docs", "toolId":"browser.read", "input":{"url":"https://docs.example.org/manual"}, "intervalMs":86400000 }`
- `PATCH /v1/automations/<id>` with `{ "enabled": false }` to pause or `true` to resume.
- `DELETE /v1/automations/<id>`

Use the local CLI so the master token stays in the Termux/local process environment and is never pasted into the hosted panel:

```sh
export SHOWOS_BROWSER_TOKEN="YOUR_LOCAL_MASTER_TOKEN"
node native-agent/automation-cli.mjs list
node native-agent/automation-cli.mjs add '{"id":"daily-docs","goal":"Read public docs","toolId":"browser.read","input":{"url":"https://docs.example.org/manual"},"intervalMs":86400000}'
node native-agent/automation-cli.mjs disable daily-docs
node native-agent/automation-cli.mjs enable daily-docs
node native-agent/automation-cli.mjs delete daily-docs
``

The CLI rejects non-loopback URLs and redirects, and currently permits scheduling only the read-only browser tool. Do not put the master token in a hosted web page, localStorage, source control or chat.

### Local AI planning

With Ollama running locally and `SHOWOS_OLLAMA_MODEL` set, the service exposes:

```sh
curl -sS http://127.0.0.1:8789/v1/plan \\
  -H "Authorization: Bearer $SHOWOS_BROWSER_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"goal":"Read the official manual for the approved public documentation host"}'
```

The planner returns a proposal only. The caller reviews it and then submits the validated plan to `POST /v1/execute-plan`. Paired tokens can use `browser.read`; when the Supabase read adapter is configured, newly paired devices also receive `supabase:read`. That tool requires the active user's Supabase JWT in `X-ShowOS-Session`, uses the public anon key plus RLS, and selects only approved operational columns from events, companies, projects, staff, inventory, incidents and logistics. It excludes finance, notes, contacts, serial numbers and all writes. Query results are returned to the caller but redacted from SQLite task persistence. Existing paired devices must be paired again after enabling Supabase read. The agent cannot issue hardware commands, alter SHOW OS records, run shell commands or bypass approvals. Ollama must be installed locally and the model downloaded separately; no cloud LLM is required or called by this mode.

## Production hardening still required
- Chromium must run in a disposable isolated container with outbound network egress filtered to approved public destinations; application DNS validation is defence-in-depth, not sufficient protection against DNS rebinding.
- No host filesystem mounts, production secrets, local agent ports, or cloud metadata access from the browser container.
- Install/manage the service as a supervised local process and protect the SQLite file with OS account and disk encryption.
- Do not bind the service to a public interface. Do not enable write actions without separate typed tools, scopes, approval and rollback.
