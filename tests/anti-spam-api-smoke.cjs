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

async function callRpc(name, payload) {
  const response = await fetch(url + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  const body = await response.text();
  return { response, body };
}

const base = {
  p_title: "Automated anti-spam test",
  p_category: "سایر",
  p_price: "توافقی",
  p_area: "مرودشت",
  p_description: "This request must never create an ad.",
  p_seller: "CI Test",
  p_phone: "09123456789",
  p_icon: "📦",
  p_details: {},
};

(async () => {
  const honeypot = await callRpc("submit_ad_guarded", {
    ...base,
    p_website: "filled-by-automated-bot",
    p_form_started_at: new Date(Date.now() - 5000).toISOString(),
    p_idempotency_key: crypto.randomUUID(),
  });
  assert(!honeypot.response.ok, "Honeypot request unexpectedly succeeded.");
  assert(honeypot.body.includes("AD_SUBMISSION_REJECTED"), "Honeypot rejection was not returned by the live RPC.");

  const tooFast = await callRpc("submit_ad_guarded", {
    ...base,
    p_website: "",
    p_form_started_at: new Date().toISOString(),
    p_idempotency_key: crypto.randomUUID(),
  });
  assert(!tooFast.response.ok, "Too-fast submission unexpectedly succeeded.");
  assert(tooFast.body.includes("AD_SUBMISSION_REJECTED"), "Minimum-time rejection was not returned by the live RPC.");

  const legacy = await callRpc("submit_ad", base);
  assert(!legacy.response.ok, "Legacy unguarded submit_ad RPC is still callable.");
  assert(
    legacy.response.status === 401 ||
    legacy.response.status === 403 ||
    legacy.body.includes("42501") ||
    legacy.body.toLowerCase().includes("permission denied"),
    "Legacy submit_ad RPC failed for an unexpected reason: " + legacy.response.status + " " + legacy.body.slice(0, 250)
  );

  console.log("Live Supabase anti-spam RPC integration passed: honeypot blocked, timing blocked, legacy RPC denied.");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
