import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lookupReferences, resolveReference } from "../lib/reference-catalog";
import { packageIdentity } from "../lib/package-identity";
const identity = {
  name: "Favipill 800",
  strength: "800 mg",
  formulation: "tablet",
};
test("reference catalog requires matching label and optional attributes and keeps source rights", async (t) => {
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const sha1 = "68b4d8a270ee65259e16fea7238c61681746df43";
  const fetcher = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ query: { pages: [{ imageinfo: [{ sha1 }] }] } }),
  );
  const [photo] = await lookupReferences(identity);
  assert.ok(photo);
  assert.equal(fetcher.mock.callCount(), 1);
  assert.match(photo.credit, /Biswarup Ganguly/);
  assert.equal(
    photo.licenseUrl,
    "https://creativecommons.org/licenses/by/3.0/",
  );
  assert.equal(
    readFileSync("public" + photo.imageUrl)
      .subarray(8, 12)
      .toString(),
    "WEBP",
  );
  assert.deepEqual(
    resolveReference(
      { ...identity, manufacturer: "Optimus Pharma Private Limited" },
      photo.id,
    ),
    photo,
  );
  for (const change of [
    { name: "Dolo 650" },
    { name: "Telma 40" },
    { name: "Favipill XR" },
    { strength: "400 mg" },
    { strength: "" },
    { formulation: "" },
    { formulation: "capsule" },
    { variant: "SR" },
    { manufacturer: "Another manufacturer" },
    { packageType: "bottle" },
  ]) {
    assert.equal(resolveReference({ ...identity, ...change }, photo.id), null);
    assert.deepEqual(await lookupReferences({ ...identity, ...change }), []);
  }
  assert.equal(fetcher.mock.callCount(), 1);
  assert.equal(resolveReference(identity, "supplied-image-url"), null);
  now += 3600001;
  fetcher.mock.mockImplementation(async () => {
    throw Error("offline");
  });
  assert.equal((await lookupReferences(identity))[0].id, photo.id);
  now += 60001;
  fetcher.mock.mockImplementation(async () =>
    Response.json({ query: { pages: [{ imageinfo: [{ sha1: "changed" }] }] } }),
  );
  assert.deepEqual(await lookupReferences(identity), []);
});
test("only a consistently stated solid dose form supplies a missing package form", () => {
  assert.equal(
    packageIdentity({
      ...identity,
      formulation: undefined,
      occurrences: [{ unit: "tablet" }],
    }).formulation,
    "tablet",
  );
  assert.equal(
    packageIdentity({
      ...identity,
      formulation: undefined,
      occurrences: [{ unit: "ml" }],
    }).formulation,
    "",
  );
  assert.equal(
    packageIdentity({
      ...identity,
      formulation: undefined,
      occurrences: [{ unit: "tablet" }, { unit: "capsule" }],
    }).formulation,
    "",
  );
});
