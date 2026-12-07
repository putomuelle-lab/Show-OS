# SHOW OS Universal Agent — Desktop Bridge

This repository contains its own independent copy of the local desktop bridge.
It is not shared with the other SHOW OS application and does not depend on TinyFish.

## Current foundation (0.1.0)

- Local-only HTTP service bound to `127.0.0.1`.
- Bearer-token authentication via `SHOWOS_AGENT_TOKEN`.
- Screen capture endpoint.
- Allowlisted mouse, typing, scroll and keyboard actions.
- Every input action requires `approved: true`.
- No shell execution, arbitrary code execution, file deletion, or unrestricted process launch.

## Run on Windows / macOS / Linux

Python 3.10+ is recommended.

```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Set a unique secret locally (never commit it):

```bash
# macOS/Linux
export SHOWOS_AGENT_TOKEN="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
python agent.py
```

PowerShell:

```powershell
$env:SHOWOS_AGENT_TOKEN = [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
python agent.py
```

The service listens only on loopback port 8765. Do not bind it to 0.0.0.0 or expose it directly.
Remote control must be added through an authenticated, encrypted pairing relay with device revocation and explicit user consent.

## API

All endpoints require `Authorization: Bearer <local-token>`.

- `GET /v1/health`
- `GET /v1/screen` — PNG encoded as base64
- `POST /v1/action` — JSON action plus `approved: true`

Supported actions: `click`, `type_text`, `hotkey` (strict allowlist), `scroll`.

## Roadmap

1. Browser automation adapter (Playwright, isolated browser profile).
2. Native adapters for professional software APIs / OSC / MIDI where available.
3. Windows and macOS packaging and signed installers.
4. Android companion and iOS companion using platform-permitted automation.
5. Authenticated remote pairing relay, audit trail, approval queue and emergency stop.

The bridge is a local execution component, not yet a complete cloud-connected autonomous agent.
