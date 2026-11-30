// Run only against a disposable local Compose project. This recreates its web container.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const origin = "http://localhost:3000";
const transcript = "Demo A ki ek goli 08:30 par, aadhi goli 20:15 par.";
const headers = { origin, "content-type": "application/json" };
async function write(path, body, method = "POST") {
  const response = await fetch(origin + path, {
    method,
    headers,
    ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15000),
  });
  assert.ok(response.ok, method + " " + path + " returned " + response.status);
  const cookie = response.headers.get("set-cookie");
  if (cookie) headers.cookie = cookie.split(";")[0];
  return response.json();
}
const home = await fetch(origin);
assert.match(await home.text(), /दवा का कार्ड बनाएँ/);
const draft = await write("/api/drafts", { transcript });
const path = "/api/drafts/" + draft.id;
let result = await write(path + "/extract", {
  revision: draft.revision,
  mode: "demo",
});
const row = result.review.rows[0];
// A two-pixel test PNG exercises decoding and persistence without using patient imagery.
const uploaded = await write("/api/package-photos", {
  action: "upload", draftId: draft.id, revision: result.revision, rowId: row.id,
  identity: {name: row.name, strength: row.strength, formulation: "tablet"},
  encoded: "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEUlEQVQImWOILM6PLM5ngFAAIioE7ZnAJY8AAAAASUVORK5CYII=",
});
const photoPath = "/api/package-photos/" + uploaded.id;
assert.equal((await fetch(origin + photoPath)).status, 404);
row.photoChoice = {kind: "actual", id: uploaded.id};
row.matched = true;
result = await write(
  path,
  { revision: result.revision, review: result.review },
  "PATCH",
);
result = await write(path + "/verify", {
  revision: result.revision,
  assertedDemoReview: true,
});
result = await write(path + "/publish", { revision: result.revision });
const publicURL = origin + "/c/" + result.cardToken;
async function assertCard() {
  const page = await fetch(publicURL, {
    headers: { connection: "close" },
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.ok(html.includes(photoPath));
  const photo = await fetch(origin + photoPath);
  assert.equal(photo.status, 200);
  assert.equal(Buffer.from(await photo.arrayBuffer()).subarray(8,12).toString(), "WEBP");
  for (const expected of ["08:30", "20:15", "1/2 गोली", "Demo A"])
    assert.ok(
      html.includes(expected),
      "Missing reviewed public field: " + expected,
    );
  assert.ok(
    !html.includes(transcript),
    "Private transcript appeared on public card",
  );
}
await assertCard();
execFileSync(
  "docker",
  [
    "compose",
    "up",
    "--force-recreate",
    "--no-build",
    "-d",
    "--wait",
    "--wait-timeout",
    "150",
  ],
  { stdio: "inherit" },
);
// A recreated container closes the old host-side keep-alive socket. Retry only
// transport failures during reconnection. A missing or changed card fails immediately.
const deadline = Date.now() + 25000;
while (true) {
  try {
    await assertCard();
    break;
  } catch (error) {
    if (
      !(error instanceof TypeError) ||
      error.message !== "fetch failed" ||
      Date.now() >= deadline
    )
      throw error;
    await delay(300);
  }
}
console.log(
  "Keyless publication, card and package-photo persistence passed after container recreation.",
);
