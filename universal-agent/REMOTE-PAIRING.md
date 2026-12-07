# Remote pairing protocol — SHOW OS Universal Agent

Status: design contract, not yet enabled in production.

## Independent identity
- Authority: SHOW OS application identity (Supabase session).
- Worker: this repository's SHOW OS Agent Gateway only.
- Device credential: random, per-device, revocable secret stored in the OS credential store.
- No credential, database, queue, or device identity is shared with SHOW OS Academy.

## Two connection modes
1. Local: browser/app connects to the desktop bridge on 127.0.0.1 with a per-install bearer token.
2. Remote: desktop bridge makes an outbound TLS connection to the SHOW OS relay. No inbound port forwarding and no public listener on the computer.

## Pairing lifecycle
1. Signed-in owner requests a short-lived, single-use pairing challenge.
2. Desktop displays the challenge and user approves pairing locally.
3. Worker validates the signed-in Supabase identity and consumes the challenge atomically.
4. Device receives a unique revocable credential; only its hash is stored server-side.
5. Remote commands are scoped to that owner's device, expire quickly, carry a unique command ID and require explicit approval for consequential actions.
6. Owner can revoke a device immediately. Revocation closes its relay session and rejects queued commands.

## Relay contract
- WSS only; authenticated device connection and authenticated owner session.
- Durable queue/session state (Cloudflare Durable Objects or an equivalent persistent relay).
- Heartbeats, bounded queue, command expiry, cancellation and emergency stop.
- Append-only audit metadata; never log screenshots, typed secrets, passwords or full message contents.
- Never accept shell commands, arbitrary code, unrestricted file access, MFA/CAPTCHA bypass, or silent purchases/publishing/deletion.
- Live-show controls require a separate high-risk approval and a safe-state/rollback design.

## Required infrastructure before enabling
- Dedicated Durable Object namespace and migration for this Worker.
- Secret for signing short-lived pairing challenges.
- Supabase JWT verification configured server-side (never expose service-role keys to the browser).
- Per-device credential hashing, revocation table and rate limits.
- Tests for cross-user isolation, replay, expiry, revoked devices, origin checks and reconnects.

## Release gate
Remote mode remains disabled until authentication, durable storage, security tests and a staging deployment pass. Local mode remains available independently.
