import { pathToFileURL } from "node:url";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

function localBaseUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "http:" || !LOOPBACK_HOSTS.has(url.hostname) || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("SHOWOS_AGENT_URL must be a plain HTTP loopback URL; the master token is never sent to remote hosts");
  }
  return url;
}

export function createAutomationClient({ baseUrl = "http://127.0.0.1:8789", token, fetchImpl = fetch } = {}) {
  const base = localBaseUrl(baseUrl);
  if (typeof token !== "string" || token.length < 32) throw new Error("SHOWOS_BROWSER_TOKEN must contain at least 32 characters");
  if (typeof fetchImpl !== "function") throw new TypeError("fetch implementation required");
  async function request(path, method = "GET", body) {
    const response = await fetchImpl(new URL(path, base), {
      method,
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
      headers: { Authorization: "Bearer " + token, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || ("Automation API returned HTTP " + response.status));
    return data;
  }
  return Object.freeze({
    list: () => request("/v1/automations"),
    add: schedule => {
      if (!schedule || schedule.toolId !== "browser.read") throw new Error("Only the read-only browser.read tool can be scheduled through this client");
      return request("/v1/automations", "POST", schedule);
    },
    setEnabled: (id, enabled) => {
      if (typeof enabled !== "boolean") throw new TypeError("enabled must be boolean");
      return request("/v1/automations/" + encodeURIComponent(id), "PATCH", { enabled });
    },
    remove: id => request("/v1/automations/" + encodeURIComponent(id), "DELETE")
  });
}

function usage() {
  return `SHOW OS local automation CLI

Environment:
  SHOWOS_BROWSER_TOKEN   Master token (kept in the local process environment)
  SHOWOS_AGENT_URL       Optional loopback URL; default http://127.0.0.1:8789

Commands:
  node native-agent/automation-cli.mjs list
  node native-agent/automation-cli.mjs add '{"id":"daily-docs","goal":"Read NovaStar docs","toolId":"browser.read","input":{"url":"https://docs.novastar.tech/"},"intervalMs":86400000}'
  node native-agent/automation-cli.mjs enable <id>
  node native-agent/automation-cli.mjs disable <id>
  node native-agent/automation-cli.mjs delete <id>

Only read-only browser research is currently schedulable. Interval: 60 seconds to 30 days.
`;
}

export async function main(argv = process.argv.slice(2), env = process.env, output = console) {
  const [command, arg] = argv;
  if (!command || command === "help" || command === "--help") { output.log(usage()); return 0; }
  const client = createAutomationClient({ baseUrl: env.SHOWOS_AGENT_URL || "http://127.0.0.1:8789", token: env.SHOWOS_BROWSER_TOKEN });
  let result;
  if (command === "list") result = await client.list();
  else if (command === "add") {
    if (!arg) throw new Error("add requires one JSON schedule argument");
    let schedule;
    try { schedule = JSON.parse(arg); } catch { throw new Error("Schedule argument must be valid JSON"); }
    result = await client.add(schedule);
  } else if (command === "enable" || command === "disable") {
    if (!arg) throw new Error(command + " requires a schedule id");
    result = await client.setEnabled(arg, command === "enable");
  } else if (command === "delete") {
    if (!arg) throw new Error("delete requires a schedule id");
    result = await client.remove(arg);
  } else throw new Error("Unknown command: " + command + "\n" + usage());
  output.log(JSON.stringify(result, null, 2));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    console.error("SHOW OS automation:", String(error?.message || error));
    process.exitCode = 1;
  });
}
