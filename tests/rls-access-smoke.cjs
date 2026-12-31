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

async function get(path) {
  const response = await fetch(url + "/rest/v1/" + path, {
    headers,
    signal: AbortSignal.timeout(15000),
  });
  return { response, body: await response.text() };
}

async function rpc(name, payload = {}) {
  const response = await fetch(url + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  return { response, body: await response.text() };
}

function denied(result, label) {
  assert(
    [401, 403].includes(result.response.status),
    label + " must be denied to anonymous visitors; got " +
      result.response.status + " " + result.body.slice(0, 240)
  );
}

(async () => {
  const hidden = await get("ads?select=id,status&status=neq.approved&limit=1");
  assert(hidden.response.ok, "Public ads endpoint failed: " + hidden.response.status);
  const hiddenRows = JSON.parse(hidden.body);
  assert(
    Array.isArray(hiddenRows) && hiddenRows.length === 0,
    "Anonymous visitor can see non-approved ads."
  );

  for (const table of [
    "analytics_events?select=id&limit=1",
    "ad_messages?select=id&limit=1",
    "ad_conversations?select=id&limit=1",
    "ad_reports?select=id&limit=1",
    "divar_sync_runs?select=run_id&limit=1",
    "webpush_subscriptions?select=id&limit=1",
  ]) {
    denied(await get(table), table);
  }

  denied(
    await rpc("admin_analytics", {}),
    "Admin analytics RPC"
  );

  denied(
    await rpc("submit_ad_guarded", {
      p_title: "Guest posting must be blocked",
      p_category: "سایر",
      p_price: "توافقی",
      p_area: "مرودشت",
      p_description: "",
      p_seller: "Guest",
      p_phone: "09123456789",
      p_icon: "📦",
      p_details: {},
      p_website: "",
      p_form_started_at: new Date(Date.now() - 5000).toISOString(),
      p_idempotency_key: crypto.randomUUID(),
    }),
    "Anonymous ad submission RPC"
  );

  denied(
    await rpc("lookup_ad_submission", { p_idempotency_key: crypto.randomUUID() }),
    "Anonymous ad submission lookup RPC"
  );

  console.log(
    "Live RLS smoke passed: anonymous visitors see only approved ads, cannot create or look up ad submissions, cannot read private analytics, messages, conversations, reports, sync state or push subscriptions, and cannot execute admin analytics."
  );
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
