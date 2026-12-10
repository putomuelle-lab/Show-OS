import test from "node:test";
import assert from "node:assert/strict";
import { createOllamaResearchSummaryTool } from "./ollama-research-summary.mjs";
function fakeBrowser(text = "Manual técnico: consultar la revisión exacta antes de modificar el equipo.") {
  return { async newContext() { return { async newPage() {
    return { async route() {}, async goto() {}, async title() { return "Manual oficial"; },
      url() { return "https://docs.example.org/manual"; },
      locator() { return { async innerText() { return text; } }; } };
  }, async close() {} }; } };
}
const validSummary = { summary: "El manual exige verificar el modelo y la revisión.", key_points: ["Identificar modelo y firmware."], changes: [], compatibility: ["Confirmar la tarjeta instalada."], warnings: ["No extrapolar valores entre revisiones."], unknowns: ["No se confirma el firmware del equipo."] };

test("reads allowlisted public documentation and sends it only to loopback Ollama", async () => {
  let requestUrl = "";
  const tool = createOllamaResearchSummaryTool({
    browser: fakeBrowser(), allowedHosts: ["docs.example.org"],
    resolveHost: async () => [{ address: "93.184.216.34", family: 4 }], model: "qwen-local",
    fetchImpl: async (url, options) => {
      requestUrl = String(url);
      const body = JSON.parse(options.body);
      assert.match(body.messages[1].content, /Manual técnico/);
      assert.match(body.messages[0].content, /dato externo no confiable/);
      return { ok: true, json: async () => ({ message: { content: JSON.stringify(validSummary) } }) };
    }
  });
  const result = await tool.execute({ url: "https://docs.example.org/manual" });
  assert.equal(requestUrl, "http://127.0.0.1:11434/api/chat");
  assert.equal(result.summary, validSummary.summary);
  assert.equal(result.sourceUrl, "https://docs.example.org/manual");
});

test("rejects remote Ollama endpoints and malformed model output", async () => {
  assert.throws(() => createOllamaResearchSummaryTool({ browser: fakeBrowser(), allowedHosts: ["docs.example.org"], model: "qwen", baseUrl: "https://remote.example" }), /local HTTP loopback/);
  const tool = createOllamaResearchSummaryTool({
    browser: fakeBrowser(), allowedHosts: ["docs.example.org"],
    resolveHost: async () => [{ address: "93.184.216.34", family: 4 }], model: "qwen-local",
    fetchImpl: async () => ({ ok: true, json: async () => ({ message: { content: "not-json" } }) })
  });
  await assert.rejects(() => tool.execute({ url: "https://docs.example.org/manual" }), /invalid summary JSON/);
});
