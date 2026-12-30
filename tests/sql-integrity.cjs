const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const antiSpamMigration = fs.readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261229_free_ad_submission_antispam.sql"),
  "utf8"
);
assert(antiSpamMigration.includes("submit_ad_guarded"), "Guarded submit RPC is missing.");
assert(antiSpamMigration.includes("AD_RATE_LIMITED"), "Database rate limiting is missing.");
assert(antiSpamMigration.includes("AD_SUBMISSION_REJECTED"), "Honeypot/timing guard is missing.");
assert(antiSpamMigration.includes("600, 4"), "Per-account 10-minute limit is missing.");
assert(antiSpamMigration.includes("86400, 15"), "Per-account daily limit is missing.");
assert(antiSpamMigration.includes("600, 8"), "Per-IP 10-minute limit is missing.");
assert(antiSpamMigration.includes("86400, 30"), "Per-IP daily limit is missing.");
assert(antiSpamMigration.includes("private.ad_submission_rate_limits"), "Private rate-limit storage is missing.");
assert(
  !/grant\s+(select|insert|update|delete|all)\s+on\s+private\.ad_submission_rate_limits\s+to\s+(anon|authenticated)/i.test(antiSpamMigration),
  "Private rate-limit records must not be exposed to client roles."
);

const supabaseConfig = fs.readFileSync(path.join(process.cwd(), "supabase/config.toml"), "utf8");
assert(supabaseConfig.includes("[functions.divar-marvdasht-sync]") && supabaseConfig.includes("verify_jwt = true"), "Divar Edge Function JWT verification config is missing.");
assert(supabaseConfig.includes("[functions.webpush]") && supabaseConfig.includes("verify_jwt = false"), "Web Push Edge Function JWT configuration is missing.");

const bootstrap = fs.readFileSync(
  path.join(process.cwd(), "supabase/bootstrap/000_live_app_schema.sql"),
  "utf8"
);
assert(bootstrap.includes("create table if not exists public.ads"), "Live bootstrap is missing the ads table.");
assert(bootstrap.includes("private.ad_submission_rate_limits"), "Live bootstrap is missing private anti-spam tables.");
assert(bootstrap.includes("public.submit_ad_guarded"), "Live bootstrap is missing the guarded submission RPC.");
assert(!bootstrap.includes('grant execute on function submit_ad(text,text,text,text,text,text,text,text,jsonb) to "anon", "authenticated";'), "Legacy JSONB submit_ad RPC must not be granted to client roles.");
assert(!bootstrap.includes('grant execute on function submit_ad(text,text,text,text,text,text,text,text) to "anon", "authenticated";'), "Legacy submit_ad RPC must not be granted to client roles.");
const legacyLockdown = fs.readFileSync(path.join(process.cwd(), "supabase/migrations/20261229_lock_legacy_submit_ad_rpc.sql"), "utf8");
assert(legacyLockdown.includes("revoke execute on function public.submit_ad"), "Legacy submit RPC lockdown migration is missing.");
assert(bootstrap.includes("public.dispatch_ad_message_webpush"), "Live bootstrap is missing the Web Push trigger function.");
assert(bootstrap.includes("create extension if not exists pg_net"), "Live bootstrap is missing pg_net.");
assert(bootstrap.includes("create extension if not exists supabase_vault"), "Live bootstrap is missing Vault.");
assert(bootstrap.includes("create policy") && bootstrap.includes("enable row level security"), "Live bootstrap is missing RLS policies.");
assert(bootstrap.includes("insert into storage.buckets"), "Live bootstrap is missing ad image bucket configuration.");
assert(!bootstrap.includes("SUPABASE_SERVICE_ROLE_KEY="), "Live bootstrap must not contain project secrets.");

const migration = fs.readFileSync(
  "supabase/migrations/20261229_audit_image_upload_and_category_icon_fix.sql",
  "utf8"
);
const kotlin = fs.readFileSync(
  "android/app/src/main/java/ir/marvdasht/niazmandi/MainActivity.kt",
  "utf8"
);
const slash = String.fromCharCode(92);
const correctRegex = "[A-Za-z0-9_-]+" + slash + ".(webp|jpg|jpeg|png)";
const brokenRegex = "[A-Za-z0-9_-]+" + slash + slash + ".(webp|jpg|jpeg|png)";

assert.ok(
  migration.includes(correctRegex),
  "The corrected image path regex must contain exactly one backslash before the dot."
);
assert.ok(
  !migration.includes(brokenRegex),
  "The broken doubled-backslash regex must not return."
);
assert.ok(
  migration.toLowerCase().includes("icon = case p_category"),
  "Editing an ad must synchronize its category icon."
);
assert.ok(
  migration.includes("set search_path = ''"),
  "SECURITY DEFINER functions must keep an empty search_path."
);
assert.ok(kotlin.includes("fun isNativeApp()"), "The APK marker must remain available.");
assert.ok(
  !/openDivarContact|startDivarBatchCapture|extractVisiblePhone|batchRevealAttempts/.test(kotlin),
  "Private Divar contact reveal/capture code must not ship in the APK."
);


const legacyAnalyticsLockdown = fs.readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261230134828_20261230142000_revoke_legacy_analytics_rpc.sql"),
  "utf8"
);
assert(
  legacyAnalyticsLockdown.includes("revoke execute on function public.track_analytics_event(text, uuid, uuid) from public, anon, authenticated"),
  "Retired legacy analytics RPC must remain inaccessible to client roles."
);
const campaignAnalyticsMigration = fs.readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261230134415_campaign_analytics_event_types.sql"),
  "utf8"
);
assert(campaignAnalyticsMigration.includes("native_post_cta_click") &&
  campaignAnalyticsMigration.includes("site_share_click"),
  "Native seller acquisition analytics events must be allowed by the database migration.");

const divarUrlRegexMigration = fs.readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261230161000_fix_divar_url_regex.sql"),
  "utf8"
);
const correctDivarDot = "divar" + slash + ".ir";
const brokenDivarDot = "divar" + slash + slash + ".ir";
assert(divarUrlRegexMigration.includes(correctDivarDot), "Divar URL regex must escape the domain dot exactly once.");
assert(!divarUrlRegexMigration.includes(brokenDivarDot), "Doubled backslashes must not return in Divar URL regexes.");
assert(divarUrlRegexMigration.includes("public.auto_approve_pending_ads"), "Automatic moderation regex repair is missing.");
assert(divarUrlRegexMigration.includes("public.submit_divar_owner_ad"), "Owner-submitted Divar URL regex repair is missing.");

console.log("Database migration and native privacy integrity checks passed.");
