import { handleNativeAgent } from "./agent.js";
const buckets = new Map();

function json(data, status, cors) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff" } });
}
function corsHeaders(origin, env) {
  const allowed = [env.ALLOWED_ORIGIN, env.ACADEMY_ALLOWED_ORIGIN].map(x => String(x || "").trim()).filter(Boolean);
  return {
    "Access-Control-Allow-Origin": origin && allowed.includes(origin) ? origin : "",
    "Access-Control-Allow-Methods":"GET, POST, OPTIONS",
    "Access-Control-Allow-Headers":"Content-Type, X-SHOWOS-ACCESS-CODE",
    "Access-Control-Max-Age":"86400",
    "Vary":"Origin"
  };
}
function rateLimit(ip) {
  const now = Date.now(), windowMs = 10 * 60 * 1000, max = 15;
  const previous = (buckets.get(ip) || []).filter(t => now - t < windowMs);
  if (previous.length >= max) return false;
  previous.push(now); buckets.set(ip, previous);
  if (buckets.size > 2000) for (const [key, times] of buckets) if (!times.length || now - times.at(-1) > windowMs) buckets.delete(key);
  return true;
}
async function handle(request, env, cors, url) {
  const allowed = String(env.ALLOWED_ORIGIN || "").trim();
  const origin = request.headers.get("Origin") || "";
  if (!allowed || origin !== allowed) return json({error:"Origen no autorizado."},403,cors);
  const access = String(env.SHOWOS_TINYFISH_ACCESS_CODE || "");
  if (!access || request.headers.get("X-SHOWOS-ACCESS-CODE") !== access) return json({error:"Código de acceso incorrecto o no configurado."},401,cors);
  if (!env.TINYFISH_API_KEY) return json({error:"Falta configurar TINYFISH_API_KEY como secreto del Worker."},503,cors);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!rateLimit(ip)) return json({error:"Demasiadas consultas. Espera diez minutos."},429,{...cors,"Retry-After":"600"});
  if (url.pathname === "/api/tinyfish/health" && request.method === "GET") return json({service:"SHOW OS TinyFish Gateway",status:"online",configured:true,capabilities:["search","fetch","automation"]},200,cors);
  if (request.method !== "POST") return json({error:"Método no permitido."},405,cors);
  if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) return json({error:"Content-Type no válido."},415,cors);
  let raw, body;
  try { raw = await request.text(); if (new TextEncoder().encode(raw).byteLength > 12000) return json({error:"Solicitud superior a 12 KB."},413,cors); body = JSON.parse(raw); }
  catch { return json({error:"JSON no válido."},400,cors); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({error:"Cuerpo JSON no válido."},400,cors);
  let target, payload, method = "POST";
  if (url.pathname === "/api/tinyfish/search") {
    const query = String(body.query || "").trim().slice(0,500);
    if (query.length < 2) return json({error:"Escribe una búsqueda de al menos 2 caracteres."},400,cors);
    const params = new URLSearchParams({query});
    if (body.location) params.set("location",String(body.location).slice(0,8));
    if (body.language) params.set("language",String(body.language).slice(0,8));
    target = "https://api.search.tinyfish.ai/?" + params.toString(); method = "GET";
  } else if (url.pathname === "/api/tinyfish/fetch") {
    const urls = Array.isArray(body.urls) ? body.urls.slice(0,5) : [];
    if (!urls.length) return json({error:"Indica entre 1 y 5 URLs."},400,cors);
    for (const value of urls) { try { const u = new URL(value); if (u.protocol !== "https:") throw new Error(); } catch { return json({error:"Solo se admiten URLs HTTPS válidas."},400,cors); } }
    target = "https://api.fetch.tinyfish.ai"; payload = {urls,format:"markdown",links:true};
  } else if (url.pathname === "/api/tinyfish/automation") {
    let u; try { u = new URL(String(body.url || "")); if (u.protocol !== "https:") throw new Error(); } catch { return json({error:"La URL inicial debe ser HTTPS."},400,cors); }
    const goal = String(body.goal || "").trim().slice(0,3000);
    if (goal.length < 10) return json({error:"Describe una tarea de al menos 10 caracteres."},400,cors);
    target = "https://agent.tinyfish.ai/v1/automation/run-sse"; payload = {url:u.toString(),goal};
  } else return json({error:"Ruta no encontrada."},404,cors);
  let upstream;
  try { upstream = await fetch(target,{method,headers:{"X-API-Key":env.TINYFISH_API_KEY,...(payload?{"Content-Type":"application/json"}:{})},...(payload?{body:JSON.stringify(payload)}:{})}); }
  catch { return json({error:"No se pudo contactar con TinyFish."},502,cors); }
  if (url.pathname.endsWith("/automation") && upstream.ok) {
    const headers = new Headers(cors); headers.set("Content-Type",upstream.headers.get("Content-Type") || "text/event-stream; charset=utf-8"); headers.set("Cache-Control","no-store"); headers.set("X-Accel-Buffering","no");
    return new Response(upstream.body,{status:upstream.status,headers});
  }
  const text = await upstream.text(); let data;
  try { data = JSON.parse(text); } catch { data = {result:text.slice(0,20000)}; }
  if (!upstream.ok) { console.error("TinyFish upstream error",upstream.status); return json({error:"TinyFish no pudo completar la solicitud.",status:upstream.status},upstream.status,cors); }
  return json(data,200,cors);
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get("Origin") || "", cors = corsHeaders(origin,env);
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers:cors});
    if (url.pathname === "/" || url.pathname === "/api/agent") return json({service:"SHOW OS Native Agent",status:"ready",routes:["/api/agent/health","/api/agent/search","/api/agent/read","/api/agent/run"]},200,cors);
    if (url.pathname.startsWith("/api/agent/")) {
      const allowedOrigins = [env.ALLOWED_ORIGIN, env.ACADEMY_ALLOWED_ORIGIN].map(x => String(x || "").trim()).filter(Boolean);
      if (!origin || !allowedOrigins.includes(origin)) return json({error:"Origen no autorizado."},403,cors);
      return handleNativeAgent(request,env,cors,url);
    }
    return handle(request,env,cors,url);
  }
};


export class AgentTaskStore {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }
  async fetch(request) {
    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] !== "tasks") return new Response("Not found", {status:404});
    if (request.method === "GET" && parts.length === 1) {
      const rows = await this.ctx.storage.list({prefix:"task:", reverse:true, limit:50});
      return Response.json({tasks:Array.from(rows.values())});
    }
    if (parts.length !== 2) return new Response("Not found", {status:404});
    const key = "task:" + parts[1];
    if (request.method === "PUT") {
      const task = await request.json();
      if (!task || task.id !== parts[1]) return Response.json({error:"Invalid task"}, {status:400});
      await this.ctx.storage.put(key, task);
      return Response.json({ok:true});
    }
    if (request.method === "GET") {
      const task = await this.ctx.storage.get(key);
      return task ? Response.json(task) : Response.json({error:"Not found"}, {status:404});
    }
    return new Response("Method not allowed", {status:405});
  }
}
