import test from "node:test";
import assert from "node:assert/strict";
import { createSupabaseReadTool, SHOWOS_SUPABASE_READ_TABLES } from "./supabase-read.mjs";

test("Supabase read tool uses the user's JWT, anon key and strict operational allowlist", async () => {
  let call;
  const tool = createSupabaseReadTool({
    url: "https://project.supabase.co",
    anonKey: "public-anon-key-abcdefghijkl",
    fetchImpl: async (url, options) => {
      call = { url: String(url), options };
      return new Response(JSON.stringify([{ id: "e1", title: "Festival" }]), { status: 200 });
    }
  });
  const result = await tool.execute({ table: "showos_events", filters: { status: "confirmed" }, limit: 10 }, { supabaseAccessToken: "user-jwt-session-token-123456" });
  assert.equal(result.count, 1);
  assert.match(call.url, /rest\/v1\/showos_events/);
  assert.match(call.url, /status=eq.confirmed/);
  assert.equal(call.options.headers.apikey, "public-anon-key-abcdefghijkl");
  assert.equal(call.options.headers.Authorization, "Bearer user-jwt-session-token-123456");
  assert.equal(call.options.method, "GET");
  assert.equal(tool.persistResult, false);
  assert.equal(SHOWOS_SUPABASE_READ_TABLES.includes("showos_finance_entries"), false);
});

test("Supabase read tool rejects unapproved tables, columns, filters and write-like input", async () => {
  const tool = createSupabaseReadTool({ url: "https://project.supabase.co", anonKey: "public-anon-key-abcdefghijkl", fetchImpl: async () => new Response("[]") });
  const ctx = { supabaseAccessToken: "user-jwt-session-token-123456" };
  await assert.rejects(tool.execute({ table: "showos_finance_entries" }, ctx), /allowlist/);
  await assert.rejects(tool.execute({ table: "showos_companies", columns: ["tax_id"] }, ctx), /columns/);
  await assert.rejects(tool.execute({ table: "showos_events", filters: { user_id: "other-user" } }, ctx), /Filter is not allowed/);
  await assert.rejects(tool.execute({ table: "showos_events", method: "DELETE" }, ctx), /unsupported property/);
  await assert.rejects(tool.execute({ table: "showos_events" }, {}), /active Supabase user session/);
});

test("Supabase read tool enforces result limit and secure endpoint", async () => {
  assert.throws(() => createSupabaseReadTool({ url: "http://example.org", anonKey: "public-anon-key-abcdefghijkl" }), /HTTPS/);
  assert.throws(() => createSupabaseReadTool({ url: "https://project.supabase.co", anonKey: "sb_secret_sensitive-key-value" }), /service-role\/secret keys are forbidden/);
  assert.throws(() => createSupabaseReadTool({ url: "https://project.supabase.co", anonKey: "eyJhbGciOiJub25lIn0.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.signature" }), /service-role keys are forbidden/);
  const tool = createSupabaseReadTool({ url: "https://project.supabase.co", anonKey: "public-anon-key-abcdefghijkl" });
  await assert.rejects(tool.execute({ table: "showos_events", limit: 1000 }, { supabaseAccessToken: "user-jwt-session-token-123456" }), /limit/);
});
