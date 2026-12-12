import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";

const serverPath = fileURLToPath(new URL("../server.mjs", import.meta.url));
const token = "test-edge-agent-token-123456789";

async function freePort() {
  const probe = net.createServer();
  await new Promise((resolve, reject) => {
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", resolve);
  });
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  return port;
}

test("local gateway enforces origin, token, capabilities and simulator-only execution", { timeout: 15000 }, async t => {
  const port = await freePort();
  const origin = "https://show-os.example.test";
  const child = spawn(process.execPath, [serverPath], {
    env: { ...process.env, EDGE_AGENT_HOST: "127.0.0.1", EDGE_AGENT_PORT: String(port), EDGE_AGENT_TOKEN: token, EDGE_AGENT_ALLOWED_ORIGIN: origin },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let output = "";
  child.stdout.on("data", chunk => { output += chunk.toString(); });
  child.stderr.on("data", chunk => { output += chunk.toString(); });
  t.after(() => { if (!child.killed) child.kill("SIGTERM"); });
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Edge Agent startup timeout: " + output)), 5000);
    child.stdout.on("data", chunk => {
      if (output.includes("listening")) { clearTimeout(timeout); resolve(); }
    });
    child.once("exit", code => { clearTimeout(timeout); reject(new Error("Edge Agent exited " + code + ": " + output)); });
  });
  const base = "http://127.0.0.1:" + port;
  const headers = { Authorization: "Bearer " + token, Origin: origin };
  const preflight = await fetch(base + "/devices/register", { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type", "Access-Control-Request-Private-Network": "true" } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.equal(preflight.headers.get("access-control-allow-private-network"), "true");
  const blockedOrigin = await fetch(base + "/health", { headers: { ...headers, Origin: "https://attacker.example" } });
  assert.equal(blockedOrigin.status, 403);
  const health = await fetch(base + "/health", { headers });
  assert.equal(health.status, 200);
  assert.equal((await health.json()).hardwareWritesEnabled, false);

  const profile = {
    schemaVersion: "1.0.0", deviceId: "sim-test-01", domain: "video",
    manufacturer: "SHOW OS", model: "Virtual Video Switcher",
    adapter: { adapterId: "showos.simulator.v1", version: "1.0.0", transport: "simulator", supportStatus: "simulated" },
    capabilities: [
      { capabilityId: "set-demo-state", operation: "Set virtual state", access: "write", safetyClass: "R1", parameters: [{ name: "state", type: "enum", enum: ["ready", "standby"] }] },
      { capabilityId: "read-demo-state", operation: "Read virtual state", access: "read", safetyClass: "R0" }
    ],
    safety: { class: "R1", humanApprovalRequired: true, localOverrideRequired: true }
  };
  const register = await fetch(base + "/devices/register", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(profile) });
  assert.equal(register.status, 201);
  const invalid = await fetch(base + "/jobs/dry-run", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ deviceId: profile.deviceId, operation: "set-demo-state", parameters: { state: "unknown" } }) });
  assert.equal(invalid.status, 400);
  const plan = await fetch(base + "/jobs/dry-run", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ deviceId: profile.deviceId, operation: "set-demo-state", parameters: { state: "standby" } }) });
  assert.equal(plan.status, 200);
  assert.equal((await plan.json()).requiresHumanApproval, true);
  const read = await fetch(base + "/devices/read?deviceId=sim-test-01&operation=read-demo-state", { headers });
  assert.equal(read.status, 200);
  assert.equal((await read.json()).result.state, "ready");
  const execute = await fetch(base + "/jobs/execute", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ deviceId: profile.deviceId, operation: "set-demo-state", parameters: { state: "standby" }, approval: "LOCAL_SIMULATION_APPROVED" }) });
  assert.equal(execute.status, 200);
  const after = await fetch(base + "/devices/read?deviceId=sim-test-01&operation=read-demo-state", { headers });
  assert.equal((await after.json()).result.state.parameters.state, "standby");
});
