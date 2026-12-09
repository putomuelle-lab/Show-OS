import { createHash, randomBytes, randomUUID } from "node:crypto";

const hash = value => createHash("sha256").update(String(value)).digest("hex");
const safeEqual = (a, b) => {
  const left = Buffer.from(String(a)), right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
};
const cleanName = value => String(value || "SHOW OS device").trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 80) || "SHOW OS device";

/** One-time pairing codes and scoped device tokens. Raw tokens/codes are never persisted. */
export function createPairingManager({ store, now = () => Date.now(), codeTtlMs = 5 * 60_000, deviceTtlMs = 30 * 24 * 60 * 60_000 } = {}) {
  for (const method of ["issuePairingCode", "consumePairingCode", "saveDevice", "getDeviceByTokenHash", "listDevices", "revokeDevice"]) {
    if (typeof store?.[method] !== "function") throw new TypeError("Pairing store missing " + method);
  }
  return Object.freeze({
    issueCode() {
      const code = randomBytes(24).toString("base64url");
      const createdAt = now();
      store.issuePairingCode({ codeHash: hash(code), createdAt, expiresAt: createdAt + codeTtlMs });\n      store.appendAudit?.({ type: "device.pairing_code_issued", at: new Date(createdAt).toISOString() });
      return { code, expiresAt: new Date(createdAt + codeTtlMs).toISOString() };
    },
    exchange({ code, deviceName }) {
      if (typeof code !== "string" || code.length < 24 || code.length > 128) throw new Error("Invalid or expired pairing code");
      const timestamp = now();
      const consumed = store.consumePairingCode({ codeHash: hash(code), now: timestamp });
      if (!consumed) throw new Error("Invalid or expired pairing code");
      const token = randomBytes(32).toString("base64url");
      const device = {
        id: randomUUID(), name: cleanName(deviceName), tokenHash: hash(token),
        scopes: ["browser:read"], createdAt: timestamp, expiresAt: timestamp + deviceTtlMs
      };
      store.saveDevice(device);\n      store.appendAudit?.({ type: "device.paired", deviceId: device.id, deviceName: device.name, scopes: device.scopes, at: new Date(timestamp).toISOString() });
      return { deviceId: device.id, deviceName: device.name, token, scopes: device.scopes, expiresAt: new Date(device.expiresAt).toISOString() };
    },
    authenticate(token) {
      if (typeof token !== "string" || token.length < 32 || token.length > 256) return null;
      const device = store.getDeviceByTokenHash(hash(token));
      if (!device || device.revokedAt || device.expiresAt <= now()) return null;
      return { id: device.id, name: device.name, scopes: device.scopes };
    },
    list() {
      return store.listDevices().map(({ id, name, scopes, createdAt, expiresAt, revokedAt }) => ({
        id, name, scopes, createdAt: new Date(createdAt).toISOString(),
        expiresAt: new Date(expiresAt).toISOString(),
        revokedAt: revokedAt ? new Date(revokedAt).toISOString() : null
      }));
    },
    revoke(id) {
      if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return false;
      const revoked = store.revokeDevice({ id, revokedAt: now() });\n      if (revoked) store.appendAudit?.({ type: "device.revoked", deviceId: id, at: new Date(now()).toISOString() });\n      return revoked;
    }
  });
}
