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
- `SHOWOS_BROWSER_TOKEN`: random secret, at least 32 characters.
- `SHOWOS_BROWSER_ALLOWED_HOSTS`: comma-separated exact hostnames or deliberate `*.example.org` entries.
- `SHOWOS_BROWSER_ALLOWED_ORIGINS`: exact browser UI origins, e.g. `https://academy.example.org`; never use wildcard origins.
- Optional `SHOWOS_AGENT_DB` (defaults to `./data/showos-agent.sqlite`), `SHOWOS_BROWSER_HOST` (defaults to `127.0.0.1`), `SHOWOS_BROWSER_PORT` (defaults to `8789`).

Run:
```sh
node native-agent/browser/browser-service.mjs
```

Requests:
- `GET /health`
- `POST /v1/read` with `Authorization: Bearer <token>`, JSON `{"url":"https://docs.example.org/manual"}`, and an exact allowed Origin when called from a browser UI.

Successful reads are executed via the shared task runtime and persisted to SQLite as task and audit events. The database does not store credentials.

## Production hardening still required
- Chromium must run in a disposable isolated container with outbound network egress filtered to approved public destinations; application DNS validation is defence-in-depth, not sufficient protection against DNS rebinding.
- No host filesystem mounts, production secrets, local agent ports, or cloud metadata access from the browser container.
- Install/manage the service as a supervised local process and protect the SQLite file with OS account and disk encryption.
- Do not bind the service to a public interface. Do not enable write actions without separate typed tools, scopes, approval and rollback.
