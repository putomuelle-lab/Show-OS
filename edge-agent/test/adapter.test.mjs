import test from "node:test";
import assert from "node:assert/strict";
import { AdapterRegistry, createSimulatorAdapter } from "../adapter-registry.mjs";

const device = {
  schemaVersion: "1.0.0",
  deviceId: "sim-led-001",
  domain: "led",
  manufacturer: "SHOW OS",
  model: "Virtual LED Processor",
  adapter: { adapterId: "showos.simulator.v1", version: "1.0.0", transport: "simulator", supportStatus: "simulated" },
  capabilities: [
    { capabilityId: "led.test-pattern", operation: "set-test-pattern", access: "write", safetyClass: "R1" },
    { capabilityId: "led.status", operation: "read-status", access: "read", safetyClass: "R0" }
  ],
  safety: { class: "R1", humanApprovalRequired: true, localOverrideRequired: true }
};

test("registry resolves simulator and exposes adapter id", () => {
  const registry = new AdapterRegistry();
  registry.register(createSimulatorAdapter());
  assert.deepEqual(registry.list(), ["showos.simulator.v1"]);
  assert.ok(registry.resolve(device));
});

test("simulator dry-run accepts only declared write capability", async () => {
  const adapter = createSimulatorAdapter();
  assert.equal((await adapter.dryRun(device, "led.test-pattern", { pattern: "grid" })).accepted, true);
  await assert.rejects(() => adapter.dryRun(device, "led.status", {}), /not declared/);
  await assert.rejects(() => adapter.dryRun(device, "unknown", {}), /not declared/);
});

test("simulator execution changes only virtual state", async () => {
  const adapter = createSimulatorAdapter();
  const result = await adapter.execute(device, "led.test-pattern", { pattern: "grid" });
  assert.equal(result.simulated, true);
  assert.equal(result.executed, true);
  assert.equal(result.result.operation, "led.test-pattern");
});

test("simulator read exposes only virtual state", async () => {
  const adapter = createSimulatorAdapter();
  assert.deepEqual(await adapter.read(device), {
    deviceId: "sim-led-001",
    simulated: true,
    state: "ready"
  });
  await adapter.execute(device, "led.test-pattern", { pattern: "grid" });
  const result = await adapter.read(device);
  assert.equal(result.simulated, true);
  assert.equal(result.state.operation, "led.test-pattern");
  assert.deepEqual(result.state.parameters, { pattern: "grid" });
});
