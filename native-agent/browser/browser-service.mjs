import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { runReadOnlyBrowserTask } from "./browser-worker.mjs";

function safeEqual(a, b) {
  const left = Buffer.from(String(a)), right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}
export function createBrowserService({ browser, token, allowedHosts, maxBodyBytes = 8192 }) {
  if (!browser) throw new TypeError("browser instance required");
  if (!token || String(token).length < 32) throw new Error("SHOWOS_BROWSER_TOKEN must contain at least 32 characters");
  if (!Array.isArray(allowedHosts) || allowedHosts.length === 0) throw new Error("An explicit non-empty host allowlist is required");
  const server = createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200); res.end(JSON.stringify({ ok: true, service: "showos-readonly-browser", mode: "read_only" })); return;
    }
    if (req.method !== "POST" || req.url !== "/v1/read") {
      res.writeHead(404); res.end(JSON.stringify({ error: "Not found" })); return;
    }
    if (!safeEqual((req.headers.authorization || "").replace(/^Bearer\s+/i, ""), token)) {
      res.writeHead(401); res.end(JSON.stringify({ error: "Unauthorized" })); return;
    }
    if (!(req.headers["content-type"] || "").toLowerCase().includes("application/json")) {
      res.writeHead(415); res.end(JSON.stringify({ error: "Content-Type must be application/json" })); return;
    }
    let raw = "";
    try {
      for await (const chunk of req) {
        raw += chunk.toString("utf8");
        if (Buffer.byteLength(raw) > maxBodyBytes) {
          res.writeHead(413); res.end(JSON.stringify({ error: "Request too large" })); return;
        }
      }
      const body = JSON.parse(raw);
      if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.url !== "string") {
        res.writeHead(400); res.end(JSON.stringify({ error: "Body must contain a URL string" })); return;
      }
      const result = await runReadOnlyBrowserTask({
        browser, url: body.url, allowedHosts,
        timeoutMs: Number.isInteger(body.timeoutMs) ? body.timeoutMs : 15000,
        maxTextChars: 12000
      });
      res.writeHead(200); res.end(JSON.stringify(result));
    } catch (error) {
      const message = String(error?.message || error).slice(0, 300);
      const status = /URL|dominio|destino|credenciales|puerto|HTTP|DNS|IP|local|IPv/i.test(message) ? 400 : 502;
      res.writeHead(status); res.end(JSON.stringify({ error: message }));
    }
  });
  return server;
}
export async function startBrowserService() {
  const token = process.env.SHOWOS_BROWSER_TOKEN || "";
  const allowedHosts = String(process.env.SHOWOS_BROWSER_ALLOWED_HOSTS || "").split(",").map(x => x.trim()).filter(Boolean);
  if (!token || allowedHosts.length === 0) throw new Error("Set SHOWOS_BROWSER_TOKEN and SHOWOS_BROWSER_ALLOWED_HOSTS before startup");
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  const server = createBrowserService({ browser, token, allowedHosts });
  const host = process.env.SHOWOS_BROWSER_HOST || "127.0.0.1";
  const port = Number(process.env.SHOWOS_BROWSER_PORT || 8789);
  server.listen(port, host, () => process.stdout.write("SHOW OS read-only browser listening on " + host + ":" + port + "\n"));
  const shutdown = async () => { server.close(); await browser.close(); };
  process.once("SIGINT", shutdown); process.once("SIGTERM", shutdown);
}
if (process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href) {
  startBrowserService().catch(error => {
    process.stderr.write(String(error?.stack || error) + "\n");
    process.exitCode = 1;
  });
}
