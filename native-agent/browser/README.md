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
