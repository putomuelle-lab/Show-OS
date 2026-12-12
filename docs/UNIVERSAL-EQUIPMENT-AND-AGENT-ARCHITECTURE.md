# SHOW OS — Universal Equipment & Agent Architecture

Status: implementation baseline for the December 2026 integration.
Branch: feature/universal-equipment-agent-2026-12

## Product objective

SHOW OS is the operational control plane for live events and audiovisual production. It must coordinate people, inventory, events, systems and approved device operations. SHOW OS Academy is the training and simulation plane. Both consume the same versioned equipment capability model and the same safety rules, while retaining separate deployments, databases and credentials.

## Important distinction: web agent vs equipment controller

TinyFish-style browser automation is for web interfaces, research, portals and browser workflows. It is not a hardware driver and must never be treated as a direct DMX, audio, video or network-device control protocol.

Physical equipment control is provided by a separate SHOW OS Edge Agent running on an explicitly paired computer or gateway on the production LAN. The edge agent hosts signed/allowlisted protocol adapters. Cloud services issue authenticated, scoped jobs; the edge agent validates and executes only supported operations. Loss of cloud connectivity must not interrupt a running show or disable local emergency controls.

## Universal equipment domains

- Sound (SO): consoles, stageboxes, DSP, amplifiers, loudspeakers, RF coordination, playback and intercom.
- Lighting (LX): consoles, nodes, fixtures, dimmers, moving lights, media servers and timecode.
- Video: switchers, scalers, processors, routers, converters, capture/playback and projection.
- LED: processors, receiving systems, cabinets, mapping, calibration and monitoring.
- Networking: managed switches, VLANs, multicast, PTP, NDI, Dante/AES67 and SMPTE ST 2110 fabrics.
- Rigging, power and infrastructure: monitoring and read-only telemetry by default; safety-critical actuation is out of scope unless a certified vendor interface and independent safety case exist.
- Show control: cue systems, timecode, OSC, MIDI, GPIO and inter-system triggers.

## Adapter strategy

Use capability-based adapters, not assumptions based on brand names. Initial protocol families to evaluate and implement in separately tested adapters:

- HTTP/REST, WebSocket, vendor SDKs and documented TCP/UDP APIs.
- OSC and MIDI for show-control integration.
- Art-Net and sACN for lighting transport; DMX output only through a supported physical gateway.
- SNMP for network and device telemetry.
- NDI discovery/control where supported by the device and licensed SDK.
- NMOS IS-04/IS-05 and documented broadcast control APIs where applicable.
- Dante/AES67, Ember+, PTP and SMPTE ST 2110 only through documented vendor interfaces and compatible network infrastructure.
- Serial/USB/GPIO only through a paired edge gateway with an explicit adapter and hardware isolation.

Every adapter must declare: manufacturer/model/firmware compatibility, transport, discovery method, read capabilities, write capabilities, units/ranges, preconditions, timeout, idempotency, rollback/compensation behavior, safety class and test fixtures. Unsupported or unknown models remain visible as “discovered / unsupported”; never guess a command.

## Equipment capability contract

Each device record must include:
- stable device ID, manufacturer, model, serial (optional and access-controlled), firmware, location/rack/position and owner;
- domain and role; network endpoints stored securely; protocol and adapter version;
- advertised capabilities with read/write distinction, parameter schema, range, units and enum values;
- operational state, last-seen timestamp, health and telemetry provenance;
- risk class, required permission, approval policy and audit retention.

Use a versioned JSON Schema and capability IDs. Keep secrets and credentials in the edge agent's secret store, not in browser storage, source code, logs or Academy exports.

## Agent execution lifecycle

1. Discover equipment from an explicitly authorized site/network.
2. Identify it using protocol evidence and operator confirmation where identity is ambiguous.
3. Build a read-only topology and capability inventory.
4. Validate a proposed task against device capabilities, site policy and user permissions.
5. Present a dry-run plan, affected devices, expected values and rollback/stop behavior.
6. Obtain explicit human approval for any write action; require a second approval for high-impact actions.
7. Execute through the local edge adapter with bounds, rate limits, timeouts and interlocks.
8. Verify resulting state independently; report partial failure and leave the system in a safe state.
9. Write an immutable audit record with operator, approver, intent, commands, device response and timestamps.

## Safety classes

- R0: read-only discovery, status and telemetry.
- R1: reversible low-risk configuration with explicit operator approval.
- R2: show-affecting actions (routing, levels, cues, output changes): dry-run plus explicit approval and visible confirmation.
- R3: safety-critical operations (rigging motion, mains power switching, fire/smoke systems, emergency systems): prohibited by default. Only independent certified systems and vendor-authorized procedures may perform them; SHOW OS may display status, never bypass interlocks.

Emergency stop and local manual override always remain outside cloud/AI control. AI may recommend; it cannot override hardware safety interlocks.

## TinyFish-style agent shared by SHOW OS and Academy

- Web agent: search, fetch and browser automation through the existing dedicated Cloudflare gateway; API keys remain server-side.
- Operational agent: task planner, tool registry, approval queue, audit log and scheduler.
- Edge agent: local device discovery and protocol adapters; outbound authenticated connection, no public inbound device ports.
- Academy simulator: same equipment schemas and capability IDs, simulated devices and deterministic test scenarios; no production credentials and no real hardware writes.
- Shared contracts are versioned and tested; each product keeps independent authentication, storage and deployment.

## Security requirements

- Separate service identities and secrets for SHOW OS, Academy, TinyFish gateway and every edge agent.
- Short-lived signed job tokens, device/site scoping, replay protection, idempotency keys and request expiry.
- Origin checks are not authentication. Enforce server-side authorization on every API and database row.
- Never expose TinyFish, OpenAI, vendor or Supabase service-role keys to the browser.
- Log redacted metadata; never log passwords, API keys, RF keys or private network credentials.
- Default-deny outbound destinations and adapter commands; protect against SSRF, DNS rebinding and arbitrary URL fetches.
- Per-device command rate limits, operator-visible health and an auditable kill switch.

## Delivery plan (7 calendar days)

Day 1 — freeze scope, branch protection/backup, architecture and inventory of current routes, auth, database, workflows and deployed endpoints.
Day 2 — versioned equipment schema, adapter registry, capability catalogue and read-only simulator contracts.
Day 3 — SHOW OS equipment registry, topology, status and incident surfaces; connect to existing persistence only after RLS/auth tests.
Day 4 — edge-agent proof of concept with a simulator and one safe read-only protocol adapter; signed job envelope and audit trail.
Day 5 — Academy simulator, equipment lessons, practical exercises and assessment rubrics using the shared schema.
Day 6 — TinyFish/web-agent integration, task approvals, scheduling, observability, security and failure-mode tests.
Day 7 — end-to-end acceptance, backup/rollback, staging deployment, production smoke tests and operator handover.

A one-week target can deliver a tested operational foundation and selected working integrations. It cannot honestly guarantee native support for every manufacturer's device. Additional models require documented interfaces, hardware access and adapter validation.

## Acceptance gates

- No demo record is represented as live production data.
- Every device is identified, capability-scoped and shown as supported/unsupported.
- Read-only discovery works without enabling write access.
- Every write action is approved, bounded, logged and verified.
- Edge operation remains locally controllable during internet/cloud failure.
- Academy uses simulated devices only.
- Automated build, API, authorization, schema, adapter and rollback tests pass.
- Each product deploys independently; never merge or deploy both through one release pipeline.
