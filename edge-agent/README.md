# SHOW OS Edge Agent — foundation

This is a local gateway foundation, not a universal hardware driver. It binds to loopback by default and supports simulator profiles only. It refuses to start without `EDGE_AGENT_TOKEN`.

## Run

```bash
cd edge-agent
npm test
EDGE_AGENT_TOKEN='use-a-long-random-local-secret' npm start
```

Set `EDGE_AGENT_HOST=127.0.0.1` and optionally `EDGE_AGENT_PORT=8787`. For browser pairing, set `EDGE_AGENT_ALLOWED_ORIGIN` to the exact SHOW OS origin, for example `https://show-os.muelleaudiovisuales.com` (or your exact Vite development origin while testing). The gateway rejects other browser origins; it does not use wildcard CORS. Keep the token local and do not expose this port to the public internet.

Example:

```bash
EDGE_AGENT_HOST=127.0.0.1 \
EDGE_AGENT_PORT=8787 \
EDGE_AGENT_ALLOWED_ORIGIN='https://show-os.muelleaudiovisuales.com' \
EDGE_AGENT_TOKEN='use-a-long-random-local-secret' npm start
``

The browser UI accepts only `127.0.0.1` or `localhost` as the agent address. Browser requests require the exact allowed origin and the bearer token. A read-only simulator state endpoint is available at `GET /devices/read?deviceId=...&operation=...`.

## API

All requests require `Authorization: Bearer <EDGE_AGENT_TOKEN>`.

- `GET /health`
- `GET /devices`
- `POST /devices/register`
- `POST /jobs/dry-run`
- `POST /jobs/execute`

Execution is simulation-only and additionally requires the explicit local test marker `LOCAL_SIMULATION_APPROVED`. R3 actions are always blocked.

## Production hardware is deliberately disabled

Before enabling any real adapter, implement and review: exact manufacturer/model/firmware support, vendor documentation and licensing, parameter/range validation, signed expiring job envelopes, per-device authorization, explicit operator approval, independent state verification, rollback/compensation, immutable audit storage, rate limits and physical/local emergency override. Never connect rigging, mains power, fire/life-safety or emergency-system actuation to this agent.
