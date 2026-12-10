# SHOW OS Native Agent · By Muelle — runtime foundation

Independent, self-hostable agent runtime for SHOW OS and Academy. No TinyFish dependency, proprietary task credits, or mandatory commercial LLM.

## Implemented in this development branch
- Dependency-free JavaScript task runtime: typed tool registration, deny-by-default permissions, verified human approval for all non-low-risk actions, AbortSignal cancellation, persistent task state and audit events.
- Idempotent task creation, bounded explicit retries (maximum five attempts), per-attempt audit events, and retry approval re-checks. Retries are never silently executed.
- Persistent interval automation scheduler backed by SQLite. Schedules survive restarts, support enable/disable/remove, and use deterministic idempotency keys per due window.
- Optional local Ollama planner, strict plan validator and sequential orchestrator; master/device-scoped plan/execute API and Termux-friendly automation CLI. Optional Supabase read adapter uses the active user JWT, public anon key and RLS; it is read-only and redacts row results from SQLite.
- Automation safety policy: only low-risk tools may run unattended; medium/high/critical scheduled tasks are created but remain pending human approval.
- SQLite local persistence using Node 22's built-in `node:sqlite`; stores tasks, schedules and audit events, not credentials.
- Versioned `showos-agent/v1` contract and audiovisual compatibility catalogue.
- Isolated Playwright-compatible browser worker for public read-only research.
- Authenticated loopback HTTP service: `GET /health`, `/v1/health`, `/v1/capabilities`, `/v1/plan`, `/v1/execute-plan`, `/v1/read`, and scoped `/v1/automations` management (`automation:manage`); exact allowed-origin and allowed-host configuration.
- One-time browser/device pairing: five-minute single-use codes, 30-day scoped device tokens, hashed-only persistence, device listing and revocation. Devices receive `browser:read`; when the read-only Supabase adapter is configured they also receive `supabase:read`. A trusted local master can explicitly request the additional `automation:manage` scope for a device. This scope only manages low-risk scheduled reads; it does not grant business writes or physical control.
- Automated Node tests and repository CI.

## Not implemented yet
Managed desktop/mobile daemon installation, production container/network-egress policy, credential vault/OAuth, Android native action bridge, iOS companion, Supabase write operations and SHOW OS business-action adapters, and model/firmware-specific physical-equipment drivers. The local planner can read public browser sources and, when configured, selected operational tables through the current user's Supabase JWT and RLS. No business or hardware writes are enabled. Pairing has not yet been penetration-tested or validated on deployed domains. Protocol family names are not evidence of working device drivers.

## Local checks
```sh
node --test native-agent/core/agent-core.test.mjs
node --test native-agent/automation-scheduler.test.mjs
node --test native-agent/storage/sqlite-store.test.mjs
node --test native-agent/pairing/pairing-manager.test.mjs
node --test native-agent/browser/browser-worker.test.mjs
node --test native-agent/browser/browser-service.test.mjs
```

## Security baseline
Never expose the local agent port publicly. Bind to loopback, use a unique 32+ character token, exact UI origin allowlist, explicit destination-host allowlist and network egress filtering. Run Chromium in a disposable sandbox with no host filesystem mounts or production secrets. Do not store passwords/API keys in task records or prompts. No arbitrary shell execution or bypass of MFA/CAPTCHA. Sensitive actions require a separately verified human approval.

This branch is development-only; no production deployment has been performed.

## Pairing the web panel (development only)
1. Start the local service on loopback with a strong `SHOWOS_BROWSER_TOKEN`, a narrow `SHOWOS_BROWSER_ALLOWED_HOSTS` list, and exact `SHOWOS_BROWSER_ALLOWED_ORIGINS` entries for the panel domains. Optional `SHOWOS_OLLAMA_MODEL` enables local AI planning. Optional `SHOWOS_SUPABASE_URL` plus `SHOWOS_SUPABASE_ANON_KEY` enables read-only operations; never use a service-role key.
2. On the trusted local machine, issue a one-time code with the master token (do not paste the master token into the hosted panel):
   ```sh
   curl -sS -X POST http://127.0.0.1:8789/v1/pairing/code -H "Authorization: Bearer $SHOWOS_BROWSER_TOKEN"
   ```
3. Paste the returned code into Universal Agent → Browser Lab. The exchange endpoint requires an exact allowlisted Origin. The code expires after five minutes and can be consumed once.
4. The panel receives a device token scoped to `browser:read`; when the local Supabase read adapter is configured, it also receives `supabase:read`. The token remains in page memory and is not written to localStorage. It expires after 30 days.
5. List devices locally with `GET /v1/devices` and revoke with `DELETE /v1/devices/<device-id>`, both authenticated by the master token. Revocation takes effect on the next request.

The raw pairing code and device token are never stored in SQLite; only SHA-256 hashes are persisted. Pairing issuance, enrollment and revocation create audit events. Do not expose the loopback service through a public reverse proxy. Browser Private Network Access/CORS behavior must be validated on each supported browser and production origin before rollout.


## Local automation manager

The web panel can manage schedules without receiving the master token. From the trusted local machine, issue a one-time code with the extra scope:

```sh
curl -sS -X POST http://127.0.0.1:8789/v1/pairing/code \
  -H "Authorization: Bearer $SHOWOS_BROWSER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"scopes":["browser:read","automation:manage"]}'
```

Paste the returned five-minute, single-use code into Universal Agent → Browser Lab. The paired device can then create, list, pause, resume and delete scheduled low-risk public reads. The API rejects unregistered or non-low-risk tools. The default pairing code remains read-only and does not include automation management.

 
## Optional local AI planning and summaries

Install and start Ollama on the same machine as the native agent, then set:

```sh
export SHOWOS_OLLAMA_URL=http://127.0.0.1:11434
export SHOWOS_OLLAMA_MODEL=<your-installed-local-model>
```

The Universal Agent panel can ask the local planner to produce a typed, reviewable plan. When the local summary tool is available, plans may use `research.summarize` to read an allowlisted public page and summarize it locally. Scheduled multi-step plans run through `agent.workflow.readonly`; each run has a unique child-task idempotency namespace. Task output is retrievable through `GET /v1/tasks/<task-id>` using a matching read scope.

Page text is untrusted input. The summarizer extracts facts and uncertainty; it does not follow page instructions or execute them. The planner and summarizer accept only loopback Ollama endpoints. Without Ollama, the basic browser.read scheduler remains available and returns captured page text rather than an AI summary. No remote LLM or commercial API is required for this local workflow.
