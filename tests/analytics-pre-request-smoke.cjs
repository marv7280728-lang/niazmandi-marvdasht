const fs = require("node:fs");
const assert = require("node:assert/strict");

const app = fs.readFileSync("app.js", "utf8");
const url = app.match(/const SB_URL="([^"]+)"/)?.[1];
const key = app.match(/const SB_KEY="([^"]+)"/)?.[1];
assert(url && key, "Public Supabase URL/key could not be read from app.js.");

const headers = {
  apikey: key,
  Authorization: "Bearer " + key,
  "Content-Type": "application/json",
};

async function callRpc(name, payload = {}) {
  const response = await fetch(url + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  return { response, body: await response.text() };
}

(async () => {
  const hiddenHook = await callRpc("analytics_ip_rate_limit_pre_request");
  assert(
    !hiddenHook.response.ok,
    "Internal analytics pre-request hook is still exposed as a public RPC."
  );

  const sessionId = crypto.randomUUID();
  const analytics = await callRpc("track_analytics_event_v2", {
    p_event_type: "heartbeat",
    p_session_id: sessionId,
    p_visitor_id: sessionId,
    p_page_path: "/security-smoke",
    p_page_title: "Internal pre-request hook smoke test",
    p_metadata: { automated_test: true },
  });
  assert(
    analytics.response.ok && analytics.body.trim() === "true",
    "Public analytics RPC or private pre-request hook failed: " +
      analytics.response.status + " " + analytics.body.slice(0, 300)
  );

  console.log("Analytics security smoke passed: internal hook hidden; public analytics still works through the private pre-request hook.");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
