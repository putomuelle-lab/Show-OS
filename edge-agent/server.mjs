import http from "node:http";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { AdapterRegistry, createSimulatorAdapter } from "./adapter-registry.mjs";

const HOST = process.env.EDGE_AGENT_HOST || "127.0.0.1";
const PORT = Number(process.env.EDGE_AGENT_PORT || 8787);
const TOKEN = process.env.EDGE_AGENT_TOKEN || "";
const ALLOWED_ORIGIN = process.env.EDGE_AGENT_ALLOWED_ORIGIN || "";
const MAX_BODY = 16_384;
const devices = new Map();
const registry = new AdapterRegistry();
registry.register(createSimulatorAdapter());

function safeEqual(a, b) {
  const aa = Buffer.from(String(a)); const bb = Buffer.from(String(b));
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
function send(res, status, data) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
  res.end(JSON.stringify(data));
}
async function body(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > MAX_BODY) throw new Error("Request too large");
  }
  return raw ? JSON.parse(raw) : {};
}
function auth(req) {
  const value = req.headers.authorization || "";
  return TOKEN && value.startsWith("Bearer ") && safeEqual(value.slice(7), TOKEN);
}
function capability(device, id, access) {
  return device.capabilities.find(c => c.capabilityId === id && c.access === access);
}
function validateParameters(cap, parameters) {
  if (!parameters || typeof parameters !== "object" || Array.isArray(parameters)) return "Parameters must be an object";
  const specs = cap.parameters || [];
  const allowed = new Set(specs.map(spec => spec.name));
  if (Object.keys(parameters).some(key => !allowed.has(key))) return "Undeclared parameter";
  for (const spec of specs) {
    const value = parameters[spec.name];
    if (value === undefined) return "Missing parameter: " + spec.name;
    if (spec.type === "string" && typeof value !== "string") return "Invalid type: " + spec.name;
    if (spec.type === "boolean" && typeof value !== "boolean") return "Invalid type: " + spec.name;
    if ((spec.type === "number" || spec.type === "integer") && (typeof value !== "number" || !Number.isFinite(value))) return "Invalid type: " + spec.name;
    if (spec.type === "integer" && !Number.isInteger(value)) return "Invalid integer: " + spec.name;
    if (typeof value === "number" && ((spec.minimum !== undefined && value < spec.minimum) || (spec.maximum !== undefined && value > spec.maximum))) return "Out of range: " + spec.name;
    if (spec.type === "enum" && !(spec.enum || []).includes(value)) return "Invalid enum value: " + spec.name;
  }
  return null;
}
const server = http.createServer(async (req, res) => {
  const id = randomUUID();
  try {
    const origin = req.headers.origin;
    if (req.method === "OPTIONS") {
      if (!origin || !ALLOWED_ORIGIN || origin !== ALLOWED_ORIGIN) {
        return send(res, 403, { error: "Origin not allowed", requestId: id });
      }
      res.setHeader("access-control-allow-origin", ALLOWED_ORIGIN);
      res.setHeader("access-control-allow-methods", "GET, POST, OPTIONS");
      res.setHeader("access-control-allow-headers", "Authorization, Content-Type");
      if (req.headers["access-control-request-private-network"] === "true") {
        res.setHeader("access-control-allow-private-network", "true");
      }
      res.setHeader("access-control-max-age", "600");
      res.setHeader("vary", "Origin");
      res.writeHead(204);
      return res.end();
    }
    if (origin) {
      if (!ALLOWED_ORIGIN || origin !== ALLOWED_ORIGIN) {
        return send(res, 403, { error: "Origin not allowed", requestId: id });
      }
      res.setHeader("access-control-allow-origin", ALLOWED_ORIGIN);
      res.setHeader("vary", "Origin");
    }
    if (!auth(req)) return send(res, 401, { error: "Unauthorized", requestId: id });
    const url = new URL(req.url, "http://localhost");
    if (req.method === "GET" && url.pathname === "/health") {
      return send(res, 200, { service: "SHOW OS Edge Agent", status: "online", mode: "simulator-only", adapters: registry.list(), hardwareWritesEnabled: false });
    }
    if (req.method === "GET" && url.pathname === "/devices") {
      return send(res, 200, { devices: [...devices.values()] });
    }
    if (req.method === "GET" && url.pathname === "/devices/read") {
      const device = devices.get(url.searchParams.get("deviceId"));
      const operation = url.searchParams.get("operation");
      if (!device) return send(res, 404, { error: "Unknown device", requestId: id });
      if (!capability(device, operation, "read")) {
        return send(res, 403, { error: "Read capability not declared", requestId: id });
      }
      const adapter = registry.resolve(device);
      if (!adapter) return send(res, 409, { error: "No compatible adapter", requestId: id });
      const result = await adapter.read(device);
      return send(res, 200, { requestId: id, result });
    }
    if (req.method === "POST" && url.pathname === "/devices/register") {
      const device = await body(req);
      if (!device || device.schemaVersion !== "1.0.0" || !device.deviceId || !Array.isArray(device.capabilities) || !device.adapter) {
        return send(res, 400, { error: "Invalid equipment profile", requestId: id });
      }
      if (device.adapter.supportStatus !== "simulated") {
        return send(res, 403, { error: "This edge-agent build accepts simulator profiles only", requestId: id });
      }
      devices.set(device.deviceId, device);
      return send(res, 201, { registered: true, deviceId: device.deviceId, requestId: id });
    }
    if (req.method === "POST" && url.pathname === "/jobs/dry-run") {
      const job = await body(req);
      const device = devices.get(job.deviceId);
      if (!device) return send(res, 404, { error: "Unknown device", requestId: id });
      const cap = capability(device, job.operation, "write");
      if (!cap) return send(res, 403, { error: "Write capability not declared", requestId: id });
      if (cap.safetyClass === "R3") return send(res, 403, { error: "R3 actions are prohibited", requestId: id });
      const adapter = registry.resolve(device);
      if (!adapter) return send(res, 409, { error: "No compatible adapter", requestId: id });
      const parameters = job.parameters || {};
      const invalid = validateParameters(cap, parameters);
      if (invalid) return send(res, 400, { error: invalid, requestId: id });
      const plan = await adapter.dryRun(device, job.operation, parameters);
      return send(res, 200, { requestId: id, requiresHumanApproval: true, plan });
    }
    if (req.method === "POST" && url.pathname === "/jobs/execute") {
      const job = await body(req);
      const device = devices.get(job.deviceId);
      if (!device) return send(res, 404, { error: "Unknown device", requestId: id });
      const cap = capability(device, job.operation, "write");
      if (!cap || cap.safetyClass === "R3") return send(res, 403, { error: "Capability denied", requestId: id });
      // Simulator only. A future hardware adapter must implement a separate reviewed
      // approval authority, policy engine, signed expiring job envelope and audit sink.
      if (device.adapter.supportStatus !== "simulated" || job.approval !== "LOCAL_SIMULATION_APPROVED") {
        return send(res, 403, { error: "Execution blocked: simulator approval token required", requestId: id });
      }
      const adapter = registry.resolve(device);
      if (!adapter?.execute) return send(res, 409, { error: "Adapter cannot execute", requestId: id });
      const parameters = job.parameters || {};
      const invalid = validateParameters(cap, parameters);
      if (invalid) return send(res, 400, { error: invalid, requestId: id });
      const result = await adapter.execute(device, job.operation, parameters);
      return send(res, 200, { requestId: id, audit: { mode: "simulation", actor: "local-operator", at: new Date().toISOString() }, result });
    }
    return send(res, 404, { error: "Not found", requestId: id });
  } catch (error) {
    const status = error instanceof SyntaxError ? 400 : String(error.message).includes("too large") ? 413 : 500;
    return send(res, status, { error: status === 500 ? "Internal error" : error.message, requestId: id });
  }
});
if (!TOKEN) {
  console.error("EDGE_AGENT_TOKEN is required; refusing to start.");
  process.exit(1);
}
server.listen(PORT, HOST, () => console.log(`SHOW OS Edge Agent listening on http://${HOST}:${PORT} (simulator only)`));
