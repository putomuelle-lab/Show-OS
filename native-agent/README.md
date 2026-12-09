# SHOW OS TINYFISH · BY MUELLE — runtime foundation

Independent, self-hostable agent runtime for SHOW OS and Academy. No TinyFish dependency, proprietary task credits, or mandatory commercial LLM.

## Implemented in this development branch
- Dependency-free JavaScript task runtime: typed tool registration, deny-by-default permissions, high/critical approval verification, AbortSignal cancellation, task state and audit events.
- SQLite local persistence using Node 22's built-in `node:sqlite`; stores tasks and audit events, not credentials.
- Versioned `showos-agent/v1` contract and audiovisual compatibility catalogue.
- Isolated Playwright-compatible browser worker for public read-only research.
- Authenticated loopback HTTP service: `GET /health`, `POST /v1/read`; exact allowed-origin and allowed-host configuration; each read creates a persistent task/audit record.
- Automated Node tests and repository CI.

## Not implemented yet
Secure remote pairing/device identity, browser service installation as a managed desktop/mobile daemon, end-to-end UI connection, credential vault/OAuth, Android Accessibility actions, iOS companion, production container/network-egress policy, and model/firmware-specific physical-equipment drivers. Protocol family names are not evidence of working device drivers.

## Local checks
```sh
node --test native-agent/core/agent-core.test.mjs
node --test native-agent/storage/sqlite-store.test.mjs
node --test native-agent/browser/browser-worker.test.mjs
node --test native-agent/browser/browser-service.test.mjs
```

## Security baseline
Never expose the local agent port publicly. Bind to loopback, use a unique 32+ character token, exact UI origin allowlist, explicit destination-host allowlist and network egress filtering. Run Chromium in a disposable sandbox with no host filesystem mounts or production secrets. Do not store passwords/API keys in task records or prompts. No arbitrary shell execution or bypass of MFA/CAPTCHA. Sensitive actions require a separately verified human approval.

This branch is development-only; no production deployment has been performed.
