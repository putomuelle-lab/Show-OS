# SHOW OS Edge Agent — foundation

This is a local gateway foundation, not a universal hardware driver. It binds to loopback by default and supports simulator profiles only. It refuses to start without `EDGE_AGENT_TOKEN`.

## Run

```bash
cd edge-agent
npm test
EDGE_AGENT_TOKEN='use-a-long-random-local-secret' npm start
```

Set `EDGE_AGENT_HOST=127.0.0.1` and optionally `EDGE_AGENT_PORT=8787`. Do not expose this port to the public internet.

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
