import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { runReadOnlyBrowserTask } from "./browser-worker.mjs";
import { createAgentRuntime } from "../core/agent-core.mjs";
import { createSqliteAgentStore } from "../storage/sqlite-store.mjs";
import { createPairingManager } from "../pairing/pairing-manager.mjs";
import { createAutomationScheduler } from "../automation-scheduler.mjs";
import { createOllamaPlanner } from "../planner/ollama-planner.mjs";
import { validateAgentPlan } from "../planner/plan-validator.mjs";
import { executeAgentPlan } from "../planner/orchestrator.mjs";
import { createSupabaseReadTool } from "../tools/supabase-read.mjs";
import { createReadonlyWorkflowTool } from "../tools/readonly-workflow.mjs";
import { createOllamaResearchSummaryTool } from "../tools/ollama-research-summary.mjs";

function safeEqual(a, b) {
  const left = Buffer.from(String(a)), right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}
function bearer(req) { return (req.headers.authorization || "").replace(/^Bearer\s+/i, ""); }

export function createBrowserService({ browser, token, allowedHosts, allowedOrigins = [], maxBodyBytes = 8192, store = null, resolveHost, planner = null, supabaseReadTool = null, summarizer = null } = {}) {
  if (!browser) throw new TypeError("browser instance required");
  if (!token || String(token).length < 32) throw new Error("SHOWOS_BROWSER_TOKEN must contain at least 32 characters");
  if (!Array.isArray(allowedHosts) || allowedHosts.length === 0) throw new Error("An explicit non-empty host allowlist is required");
  if (!Array.isArray(allowedOrigins)) throw new TypeError("allowedOrigins must be an array");
  const activeSupabaseReadTool = supabaseReadTool || (process.env.SHOWOS_SUPABASE_URL && process.env.SHOWOS_SUPABASE_ANON_KEY ? createSupabaseReadTool({ url: process.env.SHOWOS_SUPABASE_URL, anonKey: process.env.SHOWOS_SUPABASE_ANON_KEY }) : null);
  const pairing = store?.issuePairingCode ? createPairingManager({ store, defaultScopes: activeSupabaseReadTool ? ["browser:read", "supabase:read"] : ["browser:read"] }) : null;
  const runtime = createAgentRuntime({
    actor: "showos-local-browser", role: "operator",
    authorize: (_actor, _role, permission) => ["browser:read", "supabase:read"].includes(permission),
    store
  });
  runtime.registerTool({
    id: "browser.read", version: "1.0.0", permissions: ["browser:read"], risk: "low",
    execute: input => runReadOnlyBrowserTask({
      browser, url: input.url, allowedHosts, resolveHost,
      timeoutMs: input.timeoutMs, maxTextChars: 12000
    })
  });
  if (activeSupabaseReadTool) runtime.registerTool(activeSupabaseReadTool);
  runtime.registerTool(createReadonlyWorkflowTool({ runtime }));
  const automationStoreReady = ["listSchedules", "saveSchedule", "deleteSchedule", "appendAudit"].every(method => typeof store?.[method] === "function");
  const scheduler = automationStoreReady ? createAutomationScheduler({ runtime, store }) : null;
  const ollamaBaseUrl = process.env.SHOWOS_OLLAMA_URL || "http://127.0.0.1:11434";
  const ollamaModel = process.env.SHOWOS_OLLAMA_MODEL;
  const activePlanner = planner || (ollamaModel ? createOllamaPlanner({ baseUrl: ollamaBaseUrl, model: ollamaModel }) : null);
  const activeSummarizer = summarizer || (ollamaModel ? createOllamaResearchSummaryTool({ browser, allowedHosts, resolveHost, baseUrl: ollamaBaseUrl, model: ollamaModel }) : null);
  if (activeSummarizer) runtime.registerTool(activeSummarizer);
  const server = createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const origin = req.headers.origin || "";
    if (origin) {
      if (!allowedOrigins.includes(origin)) {
        res.writeHead(403); res.end(JSON.stringify({ error: "Origin not allowlisted" })); return;
      }
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS, DELETE");
      res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, X-ShowOS-Session");
      res.setHeader("Access-Control-Allow-Private-Network", "true");
      res.setHeader("Access-Control-Max-Age", "600");
      res.setHeader("Vary", "Origin");
    }
    const preflightPath = ["/v1/read", "/v1/health", "/v1/capabilities", "/v1/plan", "/v1/execute-plan", "/v1/pairing/code", "/v1/pairing/exchange"].includes(req.url) || req.url.startsWith("/v1/automations") || req.url.startsWith("/v1/tasks/");
    if (req.method === "OPTIONS" && preflightPath) {
      if (!origin) { res.writeHead(403); res.end(JSON.stringify({ error: "Explicit allowlisted Origin required" })); return; }
      res.writeHead(204); res.end(); return;
    }
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200); res.end(JSON.stringify({ ok: true, service: "showos-readonly-browser", mode: "read_only", protocol: "showos-agent/v1" })); return;
    }
    const masterAuthorized = safeEqual(bearer(req), token);
    const automationDevice = !masterAuthorized && pairing ? pairing.authenticate(bearer(req)) : null;
    const automationAuthorized = masterAuthorized || Boolean(automationDevice?.scopes.includes("automation:manage"));
    if (req.method === "GET" && req.url === "/v1/health") {
      if (!masterAuthorized) { res.writeHead(401); res.end(JSON.stringify({ error: "Unauthorized" })); return; }
      res.writeHead(200); res.end(JSON.stringify({
        ok: true, agent: "SHOW OS NATIVE AGENT · BY MUELLE", version: "1.1.0",
        platform: process.platform, desktop_control: false,
        protocol: "showos-agent/v1", mode: "read_only",
        capabilities: ["browser:read", ...(activeSupabaseReadTool ? ["supabase:read"] : []), "automation:schedule:browser-read", ...(activePlanner ? ["planner:local-ollama"] : []), ...(activeSummarizer ? ["research:summarize:local-ollama"] : [])],
        planner_available: Boolean(activePlanner),
        restrictions: ["No desktop control", "No hardware writes", "No arbitrary shell", "No credentials or downloads"]
      })); return;
    }
    if (req.method === "GET" && req.url === "/v1/capabilities") {
      if (!masterAuthorized) { res.writeHead(401); res.end(JSON.stringify({ error: "Unauthorized" })); return; }
      res.writeHead(200); res.end(JSON.stringify({
        protocol: "showos-agent/v1",
        tools: runtime.listTools(),
        automation: { persistent: Boolean(scheduler), allowedToolIds: runtime.listTools().filter(tool => ["browser.read", "research.summarize", "agent.workflow.readonly"].includes(tool.id)).map(tool => tool.id), minimumIntervalMs: 60000, maximumIntervalMs: 2592000000 },
        planner: { available: Boolean(activePlanner), provider: activePlanner ? "ollama-local" : null },
        summarizer: { available: Boolean(activeSummarizer), provider: activeSummarizer ? "ollama-local" : null },
        dataAccess: { supabaseReadOnly: Boolean(activeSupabaseReadTool), usesUserJwt: true, persistsQueryResults: false },
        approvalPolicy: "Only low-risk browser reads run unattended; other risk levels require human approval."
      })); return;
    }
    const readJson = async () => {
      if (!(req.headers["content-type"] || "").toLowerCase().includes("application/json")) throw Object.assign(new Error("Content-Type must be application/json"), { status: 415 });
      let raw = "";
      for await (const chunk of req) {
        raw += chunk.toString("utf8");
        if (Buffer.byteLength(raw) > maxBodyBytes) throw Object.assign(new Error("Request too large"), { status: 413 });
      }
      try { return JSON.parse(raw); } catch { throw Object.assign(new Error("Invalid JSON"), { status: 400 }); }
    };
    if (req.url === "/v1/plan" && req.method === "POST") {
      const planDevice = !masterAuthorized && pairing ? pairing.authenticate(bearer(req)) : null;
      const browserScoped = planDevice?.scopes.includes("browser:read");
      if (!masterAuthorized && !browserScoped) { res.writeHead(401); res.end(JSON.stringify({ error: "Unauthorized" })); return; }
      if (!activePlanner) { res.writeHead(503); res.end(JSON.stringify({ error: "Local Ollama planner is not configured; set SHOWOS_OLLAMA_MODEL" })); return; }
      try {
        const body = await readJson();
        const sessionToken = req.headers["x-showos-session"];
        if (sessionToken !== undefined && (typeof sessionToken !== "string" || sessionToken.length < 20 || sessionToken.length > 8192)) {
          res.writeHead(400); res.end(JSON.stringify({ error: "Invalid Supabase session header" })); return;
        }
        const supabaseScoped = Boolean(activeSupabaseReadTool && sessionToken && (masterAuthorized || planDevice?.scopes.includes("supabase:read")));
        const availableTools = runtime.listTools().filter(tool => ["browser.read", "research.summarize"].includes(tool.id) || (supabaseScoped && tool.id === "supabase.read"));
        const plan = await activePlanner.plan({ goal: body?.goal, context: body?.context || "", tools: availableTools });
        const validated = validateAgentPlan(plan, availableTools);
        res.writeHead(200); res.end(JSON.stringify({ plan: validated, executable: !validated.needsClarification })); return;
      } catch (error) {
        res.writeHead(/Invalid|registered|Dependencies|Plan|Step|empty|identifier|characters|too large/i.test(error.message) ? 400 : 502);
        res.end(JSON.stringify({ error: String(error?.message || error).slice(0, 500) })); return;
      }
    }
    if (req.url === "/v1/execute-plan" && req.method === "POST") {
      const executeDevice = !masterAuthorized && pairing ? pairing.authenticate(bearer(req)) : null;
      const browserScoped = executeDevice?.scopes.includes("browser:read");
      if (!masterAuthorized && !browserScoped) { res.writeHead(401); res.end(JSON.stringify({ error: "Unauthorized" })); return; }
      try {
        const body = await readJson();
        if (body?.approvals !== undefined && (!body.approvals || typeof body.approvals !== "object" || Array.isArray(body.approvals))) {
          res.writeHead(400); res.end(JSON.stringify({ error: "approvals must be an object" })); return;
        }
        const sessionToken = req.headers["x-showos-session"];
        if (sessionToken !== undefined && (typeof sessionToken !== "string" || sessionToken.length < 20 || sessionToken.length > 8192)) {
          res.writeHead(400); res.end(JSON.stringify({ error: "Invalid Supabase session header" })); return;
        }
        const supabaseScoped = Boolean(activeSupabaseReadTool && sessionToken && (masterAuthorized || executeDevice?.scopes.includes("supabase:read")));
        const allowedToolIds = runtime.listTools().filter(tool => ["browser.read", "research.summarize"].includes(tool.id) || (supabaseScoped && tool.id === "supabase.read")).map(tool => tool.id);
        const result = await executeAgentPlan({
          runtime, plan: body?.plan, approvals: body?.approvals || {},
          allowedToolIds, executionContext: supabaseScoped ? { supabaseAccessToken: sessionToken } : {}
        });
        res.writeHead(200); res.end(JSON.stringify(result)); return;
      } catch (error) {
        res.writeHead(400); res.end(JSON.stringify({ error: String(error?.message || error).slice(0, 500) })); return;
      }
    }
    const taskMatch = req.url.match(/^\/v1\/tasks\/([a-zA-Z0-9_-]{3,100})$/);
    if (taskMatch && req.method === "GET") {
      const task = runtime.getTask(taskMatch[1]);
      if (!task) { res.writeHead(404); res.end(JSON.stringify({ error: "Task not found" })); return; }
      const taskDevice = !masterAuthorized && pairing ? pairing.authenticate(bearer(req)) : null;
      const requiredScope = task.toolId === "supabase.read" ? "supabase:read" : "browser:read";
      if (!masterAuthorized && !taskDevice?.scopes.includes(requiredScope)) {
        res.writeHead(403); res.end(JSON.stringify({ error: requiredScope + " scope required" })); return;
      }
      res.writeHead(200); res.end(JSON.stringify({ task })); return;
    }
    if (req.url === "/v1/automations" && req.method === "GET") {
      if (!automationAuthorized || !scheduler) { res.writeHead(scheduler ? 403 : 503); res.end(JSON.stringify({ error: scheduler ? "automation:manage scope required" : "Persistent automation store unavailable" })); return; }
      res.writeHead(200); res.end(JSON.stringify({ automations: scheduler.listSchedules() })); return;
    }
    if (req.url === "/v1/automations" && req.method === "POST") {
      if (!automationAuthorized || !scheduler) { res.writeHead(scheduler ? 403 : 503); res.end(JSON.stringify({ error: scheduler ? "automation:manage scope required" : "Persistent automation store unavailable" })); return; }
      try {
        const body = await readJson();
        const selectedTool = runtime.listTools().find(tool => tool.id === body?.toolId);
        if (!selectedTool) { res.writeHead(400); res.end(JSON.stringify({ error: "Tool is not registered" })); return; }
        if (selectedTool.risk !== "low") { res.writeHead(403); res.end(JSON.stringify({ error: "Only low-risk tools can be scheduled unattended" })); return; }
        const schedule = scheduler.addSchedule(body);
        res.writeHead(201); res.end(JSON.stringify({ automation: schedule })); return;
      } catch (error) {
        res.writeHead(error instanceof RangeError || error instanceof TypeError || /required|already exists|Invalid/.test(error.message) ? 400 : 500);
        res.end(JSON.stringify({ error: String(error?.message || error).slice(0, 300) })); return;
      }
    }
    const automationMatch = req.url.match(/^\/v1\/automations\/([a-zA-Z0-9_-]{3,100})$/);
    if (automationMatch && ["PATCH", "DELETE"].includes(req.method)) {
      if (!automationAuthorized || !scheduler) { res.writeHead(scheduler ? 403 : 503); res.end(JSON.stringify({ error: scheduler ? "automation:manage scope required" : "Persistent automation store unavailable" })); return; }
      if (req.method === "DELETE") {
        const removed = scheduler.removeSchedule(automationMatch[1]);
        res.writeHead(removed ? 200 : 404); res.end(JSON.stringify({ removed })); return;
      }
      try {
        const body = await readJson();
        if (typeof body?.enabled !== "boolean") { res.writeHead(400); res.end(JSON.stringify({ error: "enabled must be a boolean" })); return; }
        const automation = scheduler.setEnabled(automationMatch[1], body.enabled);
        res.writeHead(200); res.end(JSON.stringify({ automation })); return;
      } catch (error) {
        res.writeHead(/Unknown schedule/.test(error.message) ? 404 : 400);
        res.end(JSON.stringify({ error: String(error?.message || error).slice(0, 300) })); return;
      }
    }
    if (req.method === "POST" && req.url === "/v1/pairing/code") {
      if (!masterAuthorized) { res.writeHead(401); res.end(JSON.stringify({ error: "Unauthorized" })); return; }
      if (!pairing) { res.writeHead(503); res.end(JSON.stringify({ error: "Persistent pairing store unavailable" })); return; }
      try {
        const body = (req.headers["content-type"] || "").toLowerCase().includes("application/json") ? await readJson() : {};
        const issued = pairing.issueCode(body?.scopes ? { scopes: body.scopes } : {});
        res.writeHead(201); res.end(JSON.stringify({ code: issued.code, expiresAt: issued.expiresAt, singleUse: true })); return;
      } catch (error) {
        res.writeHead(error.status || 400); res.end(JSON.stringify({ error: String(error?.message || error).slice(0, 300) })); return;
      }
    }
    if (req.method === "POST" && req.url === "/v1/pairing/exchange") {
      if (!origin || !allowedOrigins.includes(origin)) { res.writeHead(403); res.end(JSON.stringify({ error: "Allowlisted browser Origin required" })); return; }
      if (!pairing) { res.writeHead(503); res.end(JSON.stringify({ error: "Persistent pairing store unavailable" })); return; }
      try {
        const body = await readJson();
        const device = pairing.exchange({ code: body?.code, deviceName: body?.deviceName });
        res.writeHead(201); res.end(JSON.stringify(device)); return;
      } catch (error) {
        res.writeHead(error.status || 401); res.end(JSON.stringify({ error: error.status ? error.message : "Invalid or expired pairing code" })); return;
      }
    }
    if (req.method === "GET" && req.url === "/v1/devices") {
      if (!masterAuthorized || !pairing) { res.writeHead(401); res.end(JSON.stringify({ error: "Unauthorized" })); return; }
      res.writeHead(200); res.end(JSON.stringify({ devices: pairing.list() })); return;
    }
    const revokePrefix = "/v1/devices/";
    const revokeId = req.url.startsWith(revokePrefix) ? req.url.slice(revokePrefix.length) : "";
    const revokeMatch = req.method === "DELETE" && /^[0-9a-f-]{36}$/i.test(revokeId) ? revokeId : null;
    if (revokeMatch) {
      if (!masterAuthorized || !pairing) { res.writeHead(401); res.end(JSON.stringify({ error: "Unauthorized" })); return; }
      const revoked = pairing.revoke(revokeMatch);
      res.writeHead(revoked ? 200 : 404); res.end(JSON.stringify({ revoked })); return;
    }
    if (req.method !== "POST" || req.url !== "/v1/read") {
      res.writeHead(404); res.end(JSON.stringify({ error: "Not found" })); return;
    }
    const device = !masterAuthorized && pairing ? pairing.authenticate(bearer(req)) : null;
    if (!masterAuthorized && !device?.scopes.includes("browser:read")) {
      res.writeHead(401); res.end(JSON.stringify({ error: "Unauthorized" })); return;
    }
    try {
      const body = await readJson();
      if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.url !== "string") {
        res.writeHead(400); res.end(JSON.stringify({ error: "Body must contain a URL string" })); return;
      }
      const task = runtime.createTask({
        goal: "Read-only browser research: " + body.url.slice(0, 400),
        toolId: "browser.read",
        input: { url: body.url, timeoutMs: Number.isInteger(body.timeoutMs) ? body.timeoutMs : 15000 }
      });
      const completed = await runtime.approveAndRun(task.id);
      if (completed.status !== "succeeded") {
        res.writeHead(502); res.end(JSON.stringify({ taskId: task.id, status: completed.status, error: completed.error || "Browser task failed" })); return;
      }
      res.writeHead(200); res.end(JSON.stringify({ taskId: task.id, status: completed.status, result: completed.result }));
    } catch (error) {
      const message = String(error?.message || error).slice(0, 300);
      const status = error.status || (/URL|dominio|destino|credenciales|puerto|HTTP|DNS|IP|local|IPv/i.test(message) ? 400 : 502);
      res.writeHead(status); res.end(JSON.stringify({ error: message }));
    }
  });
  server.on("listening", () => scheduler?.start());
  server.on("close", () => scheduler?.stop());
  return server;
}

export async function startBrowserService() {
  const token = process.env.SHOWOS_BROWSER_TOKEN || "";
  const allowedHosts = String(process.env.SHOWOS_BROWSER_ALLOWED_HOSTS || "").split(",").map(x => x.trim()).filter(Boolean);
  const allowedOrigins = String(process.env.SHOWOS_BROWSER_ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
  if (!token || allowedHosts.length === 0) throw new Error("Set SHOWOS_BROWSER_TOKEN and SHOWOS_BROWSER_ALLOWED_HOSTS before startup");
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  const store = createSqliteAgentStore({ path: process.env.SHOWOS_AGENT_DB || "./data/showos-agent.sqlite" });
  const server = createBrowserService({ browser, token, allowedHosts, allowedOrigins, store });
  const host = process.env.SHOWOS_BROWSER_HOST || "127.0.0.1";
  const port = Number(process.env.SHOWOS_BROWSER_PORT || 8789);
  server.listen(port, host, () => process.stdout.write("SHOW OS read-only browser listening on " + host + ":" + port + "\n"));
  const shutdown = async () => { server.close(); await browser.close(); store.close(); };
  process.once("SIGINT", shutdown); process.once("SIGTERM", shutdown);
}

if (process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href) {
  startBrowserService().catch(error => {
    process.stderr.write(String(error?.stack || error) + "\n");
    process.exitCode = 1;
  });
}
