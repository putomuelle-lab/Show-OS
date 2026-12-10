const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);

function validateLocalEndpoint(value) {
  const url = new URL(value);
  if (url.protocol !== "http:" || !LOOPBACK.has(url.hostname) || url.username || url.password || url.search || url.hash) {
    throw new Error("Ollama endpoint must be a local HTTP loopback URL");
  }
  return url;
}

/** Optional local planner. It proposes typed tool plans; it never executes tools or accepts remote LLM endpoints. */
export function createOllamaPlanner({ baseUrl = "http://127.0.0.1:11434", model, fetchImpl = fetch, timeoutMs = 45_000 } = {}) {
  const base = validateLocalEndpoint(baseUrl);
  if (!model || typeof model !== "string" || model.length > 120) throw new TypeError("A local Ollama model name is required");
  if (typeof fetchImpl !== "function") throw new TypeError("fetch implementation required");
  return Object.freeze({
    async plan({ goal, tools, context = "" } = {}) {
      if (typeof goal !== "string" || !goal.trim() || goal.length > 4000) throw new TypeError("A goal up to 4000 characters is required");
      if (!Array.isArray(tools)) throw new TypeError("Tool catalog is required");
      const catalog = tools.map(({ id, version, risk, permissions, description }) => ({ id, version, risk, permissions, description }));
      const response = await fetchImpl(new URL("/api/chat", base), {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(timeoutMs),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model, stream: false, format: "json",
          options: { temperature: 0 },
          messages: [
            { role: "system", content: [
              "Eres el planificador local de SHOW OS Native Agent · By Muelle.",
              "Devuelve exclusivamente JSON con forma {id,goal,steps:[{id,toolId,goal,input,dependsOn}]}.",
              "Solo puedes elegir toolId incluidos en el catálogo entregado. Nunca inventes herramientas.",
              "No generes comandos shell, código, URLs de control, credenciales ni instrucciones para eludir permisos.",
              "Divide el objetivo en pasos pequeños, secuenciales y verificables. Usa dependsOn solo con IDs de pasos anteriores.",
              "Si faltan datos o no existe una herramienta segura registrada, devuelve {id,goal,needsClarification:true,steps:[]}. Nunca inventes IDs de herramientas ni valores de entrada.",
              "El plan es una propuesta no ejecutada. No afirmes que una acción ya se ha realizado."
            ].join(" ") },
            { role: "user", content: JSON.stringify({ goal, context: String(context).slice(0, 8000), tools: catalog }) }
          ]
        })
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error?.message || ("Ollama returned HTTP " + response.status));
      const content = payload?.message?.content;
      if (typeof content !== "string" || !content.trim()) throw new Error("Ollama returned no plan content");
      try { return JSON.parse(content); } catch { throw new Error("Ollama returned invalid plan JSON"); }
    }
  });
}
