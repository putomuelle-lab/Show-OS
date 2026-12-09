# Isolated read-only browser worker

This module is a first Playwright-compatible browser worker for public documentation/research tasks.

## Safety boundary
- Requires an explicit domain allowlist for every task.
- Rejects URL credentials, non-HTTP(S), non-standard ports, localhost, IP literals and private/reserved DNS answers.
- Re-validates every browser request and the final navigation URL.
- Blocks downloads and service workers.
- Does not expose click, form, upload, download, credential or arbitrary-script actions.
- Returns bounded page text and a small evidence record.

## Run tests
`node --test native-agent/browser/browser-worker.test.mjs`

## Playwright integration
Install the Playwright package and Chromium in the isolated worker image. Launch Chromium in a disposable container with outbound network egress restricted to approved public destinations. DNS checks in application code are defence-in-depth, not a substitute for network-level egress filtering (which also mitigates DNS rebinding). Never run the browser with host filesystem mounts, production secrets, or access to local agent ports.

This is read-only research, not a general-purpose computer-use agent. Any future write actions must be separate typed tools with scoped permissions and verified human approval.


# SHOW OS isolated browser service

A first runnable HTTP service around the read-only Playwright worker.

## Install and start
Install Node.js 22+, then in the isolated agent runtime install Playwright and Chromium:
`npm install playwright`
`npx playwright install chromium`

Set:
- `SHOWOS_BROWSER_TOKEN`: random secret, at least 32 characters.
- `SHOWOS_BROWSER_ALLOWED_HOSTS`: comma-separated exact hostnames; wildcard entries such as `*.example.org` are supported.
- `SHOWOS_BROWSER_ALLOWED_ORIGINS`: comma-separated exact web origins allowed to call the loopback service from the SHOW OS/Academy UI; no wildcard origins are accepted.
- Optional `SHOWOS_BROWSER_HOST` (defaults to `127.0.0.1`) and `SHOWOS_BROWSER_PORT` (defaults to `8789`).

Run: `node native-agent/browser/browser-service.mjs`

POST `/v1/read` with `Authorization: Bearer <token>` and JSON `{"url":"https://docs.example.org/manual"}`. GET `/health` is a basic local health check. No CORS is enabled.

## Security
This service is read-only. It does not expose clicks, form submissions, uploads, downloads, credentials, or arbitrary script execution. The default bind is loopback. Do not bind it to a public interface. Run Chromium in a disposable container with no host filesystem mounts or production secrets and with network egress restricted to the approved public destinations. Application DNS checks are defence-in-depth; network-level egress controls are mandatory for production use.


## Task persistence

Authenticated browser reads are now executed through the shared native-agent runtime and recorded as tasks/audit events. The standalone service creates a local SQLite store at `./data/showos-agent.sqlite` by default (override with `SHOWOS_AGENT_DB`). Credentials are not stored in the task database. The service response returns the task ID and bounded read-only result.
