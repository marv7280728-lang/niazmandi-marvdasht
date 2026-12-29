const fs = require("node:fs");
const assert = require("node:assert/strict");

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

console.log("Database migration and native privacy integrity checks passed.");
