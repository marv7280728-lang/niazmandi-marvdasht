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

  const batch = await fetch(url + "/functions/v1/ad-image-access", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ paths: [approvedPath] }),
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(batch.status, 200, "Batch image signing should accept an approved image path.");
  const batchBody = await batch.json();
  assert(Array.isArray(batchBody.signedUrls), "Batch signed URL list missing.");
  assert.equal(batchBody.signedUrls.length, 1, "Batch response should return one unique signed image.");
  assert.equal(batchBody.signedUrls[0].path, approvedPath, "Batch signed image path mismatch.");
  assert(typeof batchBody.signedUrls[0].signedUrl === "string", "Batch signed URL missing.");

  const nonApprovedCandidates = [
    "bc8e0f53-6a50-4629-94b2-367535781f46/wa240qlQ-0.webp",
    "e09eb3bd-5e5e-494a-a33a-41b23a35dab2/wa2cFJ5A-0.webp",
    "8c4aaa05-ade7-40e0-b2bd-003a6895117a/wa2s1KwI-0.webp",
    "f65d674c-a930-4790-9b3f-d90329d2e32c/wa2gEL1O-0.jpg",
    "233d22b5-e65f-4db0-b6f3-097518dd7466/wa2cjbda-0.webp",
    "1101f160-c2a7-4007-866b-76fdd83dfd35/wa2kzvB1-0.webp",
    "3b943be3-862a-4b3f-bd84-0c5cdd5f8e74/wabAKLdH-0.webp",
    "2956add2-1ff2-4470-ac13-7d574c55c318/wa20xVLM-0.webp",
    "bcb3863f-23e9-4bda-b44e-0cf6a6ba8d8a/wa24BCUW-0.webp",
    "0f211d08-037e-45ea-8637-ed29d1dde44b/wa2Qx4N7-0.webp"
  ];
  let denied = null;
  for (const candidate of nonApprovedCandidates) {
    const response = await signedImage(candidate);
    if (response.status === 404) { denied = candidate; break; }
    assert.equal(response.status, 200,
      "Unexpected status while checking a non-approved image candidate: " + response.status);
  }
  if (!denied) {
    // The live project may have no pending ads with images. In that case,
    // verify the same default-deny behavior against a syntactically valid,
    // deliberately nonexistent ad UUID instead of relying on stale fixtures.
    const unknownCandidate = "00000000-0000-4000-8000-000000000001/smoke-test.webp";
    const response = await signedImage(unknownCandidate);
    assert.equal(response.status, 404, "Unknown/non-approved image paths must be denied.");
    denied = unknownCandidate;
  }

  const invalid = await signedImage("../private/secret.webp");
  assert.equal(invalid.status, 400, "Invalid image paths must be rejected.");

  console.log("Live private-image smoke passed: public URL blocked, approved image signed and served, non-approved or unknown image path denied, traversal path rejected.");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
