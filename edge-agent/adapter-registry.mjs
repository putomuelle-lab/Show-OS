/**
 * Vendor-neutral adapter registry.
 * Only the simulator is enabled. Real hardware adapters must be separately
 * reviewed, tested against the exact model/firmware and explicitly enabled.
 */
export class AdapterRegistry {
  #adapters = new Map();

  register(adapter) {
    if (!adapter || typeof adapter.id !== "string" ||
        typeof adapter.supports !== "function" ||
        typeof adapter.read !== "function" ||
        typeof adapter.dryRun !== "function") {
      throw new TypeError("Adapter contract incomplete");
    }
    if (this.#adapters.has(adapter.id)) throw new Error("Duplicate adapter: " + adapter.id);
    this.#adapters.set(adapter.id, adapter);
  }

  resolve(device) {
    for (const adapter of this.#adapters.values()) {
      if (adapter.supports(device)) return adapter;
    }
    return null;
  }

  list() { return [...this.#adapters.keys()]; }
}

export function createSimulatorAdapter() {
  const state = new Map();
  return {
    id: "showos.simulator.v1",
    supports(device) { return device?.adapter?.supportStatus === "simulated"; },
    async read(device) {
      return { deviceId: device.deviceId, simulated: true, state: state.get(device.deviceId) ?? "ready" };
    },
    async dryRun(device, operation, parameters = {}) {
      const capability = device.capabilities.find(c => c.capabilityId === operation && c.access === "write");
      if (!capability) throw new Error("Capability not declared for write");
      return { accepted: true, simulated: true, deviceId: device.deviceId, operation, parameters, safetyClass: capability.safetyClass };
    },
    async execute(device, operation, parameters = {}) {
      const plan = await this.dryRun(device, operation, parameters);
      state.set(device.deviceId, { operation, parameters, changedAt: new Date().toISOString() });
      return { ...plan, executed: true, result: state.get(device.deviceId) };
    }
  };
}
