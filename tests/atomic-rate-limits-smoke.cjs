// CI entry point for the atomic rate-limit migration.
const fs = require("node:fs");
const assert = require("node:assert/strict");

const sql = fs.readFileSync(
  "supabase/migrations/20261230_atomic_rate_limits.sql",
  "utf8"
);

function functionBody(name) {
  const start = sql.indexOf("create or replace function public." + name + "(");
  assert.notEqual(start, -1, name + " replacement is missing");
  const end = sql.indexOf("$$;", sql.indexOf("as $$", start));
  assert.notEqual(end, -1, name + " body terminator is missing");
  return sql.slice(start, end);
}

const send = functionBody("send_ad_message");
const report = functionBody("submit_ad_report");

assert.match(send, /set search_path=''/);
assert.match(report, /set search_path=''/);
assert.match(send, /pg_advisory_xact_lock\(hashtextextended\(uid::text,0\)\)/);
assert.ok(
  send.indexOf("pg_advisory_xact_lock") < send.indexOf("select count(*)"),
  "Message rate-limit lock must be acquired before counting"
);
assert.ok(
  send.indexOf("select count(*)") < send.indexOf("insert into public.ad_messages"),
  "Message count must be checked before insertion"
);
assert.match(send, /created_at>now\(\)-interval '1 minute'/);
assert.match(send, />=10/);
assert.match(send, /revoke all on function public\.send_ad_message\(uuid,text\) from public,anon/);
assert.match(send, /grant execute on function public\.send_ad_message\(uuid,text\) to authenticated/);

assert.match(report, /pg_advisory_xact_lock\(hashtextextended\(uid::text\|\|':'\|\|p_ad_id::text,0\)\)/);
assert.ok(
  report.indexOf("pg_advisory_xact_lock") < report.indexOf("if exists(select 1 from public.ad_reports"),
  "Report deduplication lock must be acquired before duplicate lookup"
);
assert.ok(
  report.indexOf("if exists(select 1 from public.ad_reports") < report.indexOf("insert into public.ad_reports"),
  "Duplicate report check must happen before insertion"
);
assert.match(report, /created_at>now\(\)-interval '24 hours'/);
assert.match(report, /محتوای نامناسب/);
assert.match(report, /revoke all on function public\.submit_ad_report\(uuid,text,text\) from public,anon/);
assert.match(report, /grant execute on function public\.submit_ad_report\(uuid,text,text\) to authenticated/);

assert.match(sql, /create index if not exists ad_messages_sender_created_idx/);
assert.match(sql, /create index if not exists ad_reports_ad_reporter_created_idx/);
console.log("Atomic message and report rate-limit migration checks passed.");
