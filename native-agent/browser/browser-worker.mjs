import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const PRIVATE_V4 = [
  [/^0\./, "unspecified"], [/^10\./, "private"], [/^127\./, "loopback"],
  [/^169\.254\./, "link-local"], [/^172\.(1[6-9]|2\d|3[01])\./, "private"],
  [/^192\.0\.0\./, "reserved"], [/^192\.168\./, "private"],
  [/^198\.(18|19)\./, "benchmark"], [/^22[4-9]\./, "multicast/reserved"],
  [/^23\d\./, "multicast/reserved"], [/^24\d\./, "reserved"]
];

function isPublicIpv4(address) {
  return !PRIVATE_V4.some(([pattern]) => pattern.test(address));
}

function normalizeHost(host) {
  return host.toLowerCase().replace(/\.$/, "");
}

function hostAllowed(host, allowedHosts) {
  const normalized = normalizeHost(host);
  return allowedHosts.some(entry => {
    const allowed = normalizeHost(entry.replace(/^\*\./, ""));
    return normalized === allowed || (entry.startsWith("*.") && normalized.endsWith("." + allowed));
  });
}

/** Reject private/local targets and require an explicit host allowlist. */
export async function validateBrowserTarget(rawUrl, { allowedHosts = [], resolveHost = lookup } = {}) {
  let url;
  try { url = new URL(rawUrl); } catch { throw new Error("URL no válida"); }
  if (!["https:", "http:"].includes(url.protocol)) throw new Error("Solo se permite HTTP/HTTPS");
  if (url.username || url.password) throw new Error("No se permiten credenciales incrustadas en la URL");
  if (url.port && !["80", "443"].includes(url.port)) throw new Error("Puerto no permitido");
  const host = normalizeHost(url.hostname);
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Destino local o reservado bloqueado");
  }
  if (!hostAllowed(host, allowedHosts)) throw new Error("El dominio no está en la lista autorizada");
  if (isIP(host)) throw new Error("No se permiten direcciones IP directas; usa un dominio autorizado");
  const records = await resolveHost(host, { all: true, verbatim: true });
  if (!Array.isArray(records) || records.length === 0) throw new Error("No se pudo verificar el destino DNS");
  for (const record of records) {
    if (isIP(record.address) === 4 && !isPublicIpv4(record.address)) throw new Error("Destino DNS privado/reservado bloqueado");
    if (isIP(record.address) === 6) {
      const address = record.address.toLowerCase();
      if (!address.startsWith("2") && !address.startsWith("3")) throw new Error("Destino IPv6 no global bloqueado");
      if (address.startsWith("2001:") && (address.startsWith("2001:db8:") || address.startsWith("2001:0:"))) throw new Error("Destino IPv6 reservado bloqueado");
    }
  }
  return url;
}

/**
 * Read-only isolated browser task. Caller supplies a Playwright-compatible browser.
 * No clicks, forms, downloads, uploads, credentials, or arbitrary scripts.
 */
export async function runReadOnlyBrowserTask({
  browser, url, allowedHosts, resolveHost = lookup, timeoutMs = 15000,
  maxTextChars = 12000
}) {
  if (!browser || typeof browser.newContext !== "function") throw new TypeError("Playwright browser instance required");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 30000) throw new RangeError("timeoutMs must be 1000..30000");
  const target = await validateBrowserTarget(url, { allowedHosts, resolveHost });
  const context = await browser.newContext({
    acceptDownloads: false,
    javaScriptEnabled: true,
    serviceWorkers: "block",
    permissions: [],
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();
  const blocked = [];
  await page.route("**/*", async route => {
    const requestUrl = route.request().url();
    try {
      await validateBrowserTarget(requestUrl, { allowedHosts, resolveHost });
      await route.continue();
    } catch (error) {
      blocked.push({ url: requestUrl.slice(0, 500), reason: String(error.message || error) });
      await route.abort("blockedbyclient");
    }
  });
  try {
    await page.goto(target.href, { waitUntil: "domcontentloaded", timeout: timeoutMs });
    const title = await page.title();
    const finalUrl = page.url();
    await validateBrowserTarget(finalUrl, { allowedHosts, resolveHost });
    const text = (await page.locator("body").innerText({ timeout: 5000 })).slice(0, maxTextChars);
    return {
      ok: true, mode: "read_only", title: String(title).slice(0, 300),
      url: finalUrl, text, blockedRequests: blocked.slice(0, 50),
      evidence: { capturedAt: new Date().toISOString(), textLength: text.length }
    };
  } finally {
    await context.close();
  }
}
