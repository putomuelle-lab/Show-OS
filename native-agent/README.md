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
