const TABLES = Object.freeze({
  showos_events: {
    columns: ["id","title","client_name","venue","starts_at","ends_at","status","created_at"],
    filters: ["status","starts_at","ends_at","title"], order: ["starts_at","created_at"]
  },
  showos_companies: {
    columns: ["id","name","company_type","website","created_at"],
    filters: ["company_type","name"], order: ["name","created_at"]
  },
  showos_projects: {
    columns: ["id","name","project_code","company_id","event_id","status","priority","starts_at","due_at","created_at"],
    filters: ["status","priority","event_id","company_id"], order: ["due_at","created_at"]
  },
  showos_staff: {
    columns: ["id","full_name","professional_role","status","skills","certifications","created_at"],
    filters: ["status","professional_role"], order: ["full_name","created_at"]
  },
  showos_inventory_items: {
    columns: ["id","item_name","brand","model","quantity","item_condition","status","storage_location","created_at"],
    filters: ["status","item_condition","brand","model"], order: ["item_name","created_at"]
  },
  showos_incidents: {
    columns: ["id","event_id","project_id","title","category","severity","status","reported_at","resolved_at"],
    filters: ["event_id","project_id","category","severity","status"], order: ["reported_at","created_at"]
  },
  showos_logistics: {
    columns: ["id","event_id","project_id","title","origin","destination","departure_at","arrival_at","return_at","status"],
    filters: ["event_id","project_id","status"], order: ["departure_at","created_at"]
  }
});

function validateEndpoint(value) {
  const url = new URL(value);
  const local = ["127.0.0.1","localhost","[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) || url.username || url.password || url.search || url.hash) {
    throw new Error("Supabase URL must use HTTPS (HTTP is allowed only on loopback)");
  }
  return url;
}
const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;

export function createSupabaseReadTool({ url, anonKey, fetchImpl = fetch, timeoutMs = 15_000 } = {}) {
  const base = validateEndpoint(url);
  if (typeof anonKey !== "string" || anonKey.length < 20) throw new TypeError("Supabase anon/publishable key is required");
  if (anonKey.startsWith("sb_secret_")) throw new Error("Supabase service-role/secret keys are forbidden in the local agent");
  const jwtParts = anonKey.split(".");
  if (jwtParts.length === 3) {
    try {
      const claims = JSON.parse(Buffer.from(jwtParts[1], "base64url").toString("utf8"));
      if (claims.role === "service_role") throw new Error("Supabase service-role keys are forbidden in the local agent");
    } catch (error) {
      if (/service-role/.test(String(error?.message))) throw error;
    }
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetch implementation required");
  return Object.freeze({
    id: "supabase.read",
    version: "1.0.0",
    risk: "low",
    permissions: ["supabase:read"],
    persistResult: false,
    description: "Read-only SHOW OS operational data through the user's Supabase session and RLS. Input: {table,columns?,filters?,limit?,orderBy?,direction?}. Allowed tables: " + Object.keys(TABLES).join(", ") + ". No finance, contacts, serial numbers, notes, writes or SQL.",
    async execute(input, context = {}) {
      if (!context.supabaseAccessToken || typeof context.supabaseAccessToken !== "string" || context.supabaseAccessToken.length < 20 || context.supabaseAccessToken.length > 8192) {
        throw new Error("A valid active Supabase user session is required for this read");
      }
      if (!isObject(input) || typeof input.table !== "string" || !Object.hasOwn(TABLES, input.table)) throw new Error("Table is not in the operational read allowlist");
      const allowedInputKeys = new Set(["table","columns","filters","limit","orderBy","direction"]);
      if (Object.keys(input).some(key => !allowedInputKeys.has(key))) throw new Error("Input contains an unsupported property");
      const config = TABLES[input.table];
      const columns = input.columns ?? config.columns;
      if (!Array.isArray(columns) || columns.length < 1 || columns.length > config.columns.length || columns.some(c => !config.columns.includes(c)) || new Set(columns).size !== columns.length) {
        throw new Error("Requested columns are not in the table allowlist");
      }
      const filters = input.filters ?? {};
      if (!isObject(filters) || Object.keys(filters).length > 4) throw new Error("Filters must be a small object");
      for (const [key,value] of Object.entries(filters)) {
        if (!config.filters.includes(key) || !["string","number","boolean"].includes(typeof value) || String(value).length > 120) {
          throw new Error("Filter is not allowed: " + key);
        }
      }
      const limit = input.limit ?? 25;
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new RangeError("limit must be from 1 to 50");
      const orderBy = input.orderBy ?? "created_at";
      if (!config.order.includes(orderBy)) throw new Error("orderBy is not allowed");
      const direction = input.direction ?? "desc";
      if (!["asc","desc"].includes(direction)) throw new Error("direction must be asc or desc");
      const endpoint = new URL("/rest/v1/" + input.table, base);
      endpoint.searchParams.set("select", columns.join(","));
      endpoint.searchParams.set("limit", String(limit));
      endpoint.searchParams.set("order", orderBy + "." + direction);
      for (const [key,value] of Object.entries(filters)) endpoint.searchParams.set(key, "eq." + String(value));
      const response = await fetchImpl(endpoint, {
        method: "GET", redirect: "error", signal: AbortSignal.timeout(timeoutMs),
        headers: { apikey: anonKey, Authorization: "Bearer " + context.supabaseAccessToken, Accept: "application/json" }
      });
      if (!response.ok) throw new Error("Supabase read failed with HTTP " + response.status);
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error("Supabase returned an unexpected response");
      return { table: input.table, count: rows.length, rows };
    }
  });
}

export const SHOWOS_SUPABASE_READ_TABLES = Object.freeze(Object.keys(TABLES));
