# SHOW OS TINYFISH · BY MUELLE — runtime foundation

This folder is the first shared-contract and orchestration foundation for SHOW OS and Academy.

## Current implementation
- Dependency-free JavaScript task runtime in core/agent-core.mjs.
- Explicit tool registration; no arbitrary command execution.
- Permission checks, high/critical risk approval, cancellation and audit events.
- Shared versioned contract and equipment compatibility schema.
- Node built-in tests in core/agent-core.test.mjs.

## Not yet implemented
Playwright browser workers, persistent task storage, remote pairing, Android Accessibility integration, OAuth vault, and physical-device adapters. Compatibility entries marked planned are not working device drivers.

## Local test
Run: node --test native-agent/core/agent-core.test.mjs

Never expose the local agent port publicly. Bind local services to loopback, use authenticated pairing, and require model/firmware-specific validation before enabling hardware writes.

## Browser worker status

The branch now contains an authenticated loopback HTTP service (`native-agent/browser/browser-service.mjs`) and a read-only Playwright-compatible worker. The service requires a 32+ character token and an explicit host allowlist, defaults to 127.0.0.1:8789, and only exposes GET /health and POST /v1/read. It does not expose clicks, form submissions, uploads, downloads, credentials or arbitrary scripts.

The browser service dynamically loads Playwright at startup. Install `playwright` and Chromium in the isolated runtime before starting it. Run the browser worker tests with:
`node --test native-agent/browser/browser-worker.test.mjs native-agent/browser/browser-service.test.mjs`

DNS validation is defence-in-depth. Production must additionally isolate Chromium in a disposable container with network egress filtering; do not bind this service publicly.
