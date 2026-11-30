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
test("Pharmassist requires an exact reviewed pack and filters changed source revisions", async (t) => {
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const fetcher = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("timeout");
  });
  const id = {
    name: "Dolo-650",
    strength: "650 mg",
    formulation: "tablets",
    manufacturer: "Micro Labs Limited",
  };
  const candidates = await lookupReferences(id);
  assert.equal(candidates.length, 2);
  assert.equal(fetcher.mock.callCount(), 1);
  for (const p of candidates) {
    assert.equal(resolveReference(id, p.id)?.id, p.id);
    assert.equal(p.license, "CC BY 4.0");
    assert.ok(p.credit.includes("Tharaka P"));
    assert.equal(
      readFileSync("public" + p.imageUrl).toString("ascii", 8, 12),
      "WEBP",
    );
  }
  const ciplar = await lookupReferences({
    name: "Ciplar",
    strength: "10 mg",
    formulation: "tablet",
  });
  assert.equal(ciplar.length, 1);
  assert.ok(ciplar[0].sourceUrl.includes("mendeley.com"));
  for (const patch of [
    { strength: "650" },
    { strength: "500 mg" },
    { formulation: "capsule" },
    { name: "Telma 40" },
    { name: "Thyronorm" },
    { variant: "XR" },
    { manufacturer: "Unknown" },
    { packageType: "bottle" },
  ]) {
    assert.deepEqual(await lookupReferences({ ...id, ...patch }), []);
    assert.equal(resolveReference({ ...id, ...patch }, candidates[0].id), null);
  }
  now += 61000;
  fetcher.mock.mockImplementation(
    async () =>
      Response.json([
        {
          id: "63f9b02e-9069-4b44-8ef7-c10c99a3fbc4",
          content_details: { sha256_hash: "changed" },
        },
      ]) as never,
  );
  assert.deepEqual(await lookupReferences(id), []);
});
