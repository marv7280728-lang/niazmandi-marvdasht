const fs = require("node:fs");
const assert = require("node:assert/strict");

const app = fs.readFileSync("app.js", "utf8");
const url = app.match(/const SB_URL="([^"]+)"/)?.[1];
const key = app.match(/const SB_KEY="([^"]+)"/)?.[1];
assert(url && key, "Supabase public configuration missing from app.js");

const headers = { apikey: key, Authorization: "Bearer " + key };

async function readApprovedImage() {
  const response = await fetch(
    url + "/rest/v1/ads?select=id,image_paths&status=eq.approved&image_paths=not.is.null&limit=1",
    { headers, signal: AbortSignal.timeout(15000) }
  );
  assert(response.ok, "Could not read public approved ads: " + response.status);
  const rows = await response.json();
  const path = rows.find(row => Array.isArray(row.image_paths) && row.image_paths.length)?.image_paths?.[0];
  assert(path, "No approved ad with an image is available for the live image test.");
  return path;
}

async function signedImage(path) {
  return fetch(url + "/functions/v1/ad-image-access", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ path }),
    signal: AbortSignal.timeout(20000),
  });
}

(async () => {
  const approvedPath = await readApprovedImage();
  const publicUrl = url + "/storage/v1/object/public/ad-images/" +
    approvedPath.split("/").map(encodeURIComponent).join("/");
  const direct = await fetch(publicUrl, { signal: AbortSignal.timeout(15000) });
  assert(!direct.ok, "Private ad image was still readable through the public object endpoint.");

  const allowed = await signedImage(approvedPath);
  assert.equal(allowed.status, 200, "Approved image should receive a signed URL.");
  const allowedBody = await allowed.json();
  assert(typeof allowedBody.signedUrl === "string", "Signed URL missing.");
  const image = await fetch(allowedBody.signedUrl, { signal: AbortSignal.timeout(20000) });
  assert.equal(image.status, 200, "Signed URL for approved image did not serve the image.");

  const pendingPath = "53a51141-9a22-460d-8c9e-917b1a8fdd6a/wa28kEwm-0.webp";
  const denied = await signedImage(pendingPath);
  assert.equal(denied.status, 404, "Anonymous visitor must not receive a pending image URL.");

  const invalid = await signedImage("../private/secret.webp");
  assert.equal(invalid.status, 400, "Invalid image paths must be rejected.");

  console.log("Live private-image smoke passed: public URL blocked, approved image signed and served, pending image denied, traversal path rejected.");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
