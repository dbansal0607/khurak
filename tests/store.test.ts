import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createClient } from "@libsql/client";
import * as store from "../lib/store";
import { extractDemo } from "../lib/extraction";
import { samples } from "../lib/samples";
import { WEEK } from "../lib/domain";

test("seven-day lifetimes, owner isolation, versioned verification, idempotent publication and disk persistence", async (t) => {
  const dir = process.env.KHURAK_TEST_DIR!;
  assert.ok(dir, "Run the isolated database test with npm test.");
  process.env.KHURAK_DATA_DIR = dir;
  process.env.STORAGE_MODE = "local";
  const owner = store.secret(),
    start = Date.UTC(2026, 10, 28, 12);
  const clock = t.mock.method(Date, "now", () => start);
  const db = await store.getDb();
  t.after(() => db.close());
  await store.quota("test-characters", "global", 10, 60000, 6);
  clock.mock.mockImplementation(() => start + 15500);
  await assert.rejects(store.quota("test-characters", "global", 10, 60000, 5), {
    status: 429,
    retryAfter: 45,
  });
  clock.mock.mockImplementation(() => start);
  await store.quota("test-characters", "global", 10, 60000, 4);
  let d = await store.createDraft(owner, samples[4].text);
  assert.equal(d.expiresAt, start + WEEK);
  await assert.rejects(store.getDraft(d.id, store.secret()), /unavailable/);
  await assert.rejects(
    store.publish(d.id, owner, d.revision),
    /current review step/,
  );
  d = await store.saveExtraction(d, owner, extractDemo(d.transcript));
  assert.throws(() => store.verify(d, owner), /Confirm the package/);
  const revBefore = d;
  const review = structuredClone(d.review!);
  review.rows[0].matched = true;
  d = await store.saveReview(d, owner, review);
  await assert.rejects(store.saveReview(revBefore, owner, review), /changed/);
  d = await store.verify(d, owner);
  const firstSign = d.revision;
  d = await store.saveReview(d, owner, review);
  await assert.rejects(store.publish(d.id, owner, firstSign), /changed/);
  d = await store.verify(d, owner);
  const publishAt = start + 6 * 86400000;
  clock.mock.mockImplementation(() => publishAt);
  const [published, simultaneous] = await Promise.all([
    store.publish(d.id, owner, d.revision),
    store.publish(d.id, owner, d.revision),
  ]);
  assert.equal(published.cardToken, simultaneous.cardToken);
  const replay = await store.publish(d.id, owner, d.revision);
  assert.equal(replay.cardToken, published.cardToken);
  const card = await store.getCard(published.cardToken!);
  assert.equal(card?.expiresAt, publishAt + WEEK);
  assert.equal(card?.medicines[0].instructions.length, 2);
  assert.equal(JSON.stringify(card).includes("transcript"), false);
  const second = createClient({
    url: store.sqliteUrl(path.join(dir, "khurak.db")),
  });
  assert.equal(
    (await second.execute("SELECT count(*) AS n FROM cards")).rows[0].n,
    1,
  );
  let legacy = await store.createDraft(owner, samples[4].text);
  legacy = await store.saveExtraction(
    legacy,
    owner,
    extractDemo(legacy.transcript),
  );
  legacy = await store.saveReview(legacy, owner, review);
  legacy = await store.verify(legacy, owner);
  delete legacy.language;
  legacy.verified!.locale = "hi-IN";
  delete legacy.verified!.projectionVersion;
  for (const m of legacy.verified!.medicines) {
    delete m.days;
    delete m.foodLabel;
    delete m.notes;
    for (const occurrence of m.instructions) delete occurrence.quantity;
  }
  await second.execute({
    sql: "UPDATE drafts SET data=? WHERE id=?",
    args: [JSON.stringify(legacy), legacy.id],
  });
  const upgraded = await store.publish(legacy.id, owner, legacy.revision);
  const migrated = await store.getCard(upgraded.cardToken!);
  assert.equal(migrated?.locale, "hi");
  assert.equal(migrated?.createdAt, publishAt);
  let batch=await store.createDraft(owner,samples[4].text);
  batch=await store.saveExtraction(batch,owner,extractDemo(batch.transcript));
  const signed={...structuredClone(batch.review!),courseStart:"2026-12-01"};
  await assert.rejects(store.confirmReview(batch,owner,batch.revision,signed),/Confirm the package/);
  signed.rows.forEach(row=>row.matched=true);
  const [approved,repeated]=await Promise.all([store.confirmReview(batch,owner,batch.revision,signed),store.confirmReview(batch,owner,batch.revision,signed)]);
  assert.equal(approved.cardToken,repeated.cardToken);
  assert.equal((await store.getCard(approved.cardToken!))?.courseStart,"2026-12-01");
  await assert.rejects(store.confirmReview(approved,owner,batch.revision,{...signed,courseStart:"2026-12-02"}));
  await assert.rejects(
    store.saveHandoff(approved, owner, approved.revision, {
      courseStart: "2026-12-05",
      pharmacistPhone: "invalid",
      sharePhone: true,
    }),
    /pharmacist phone/i,
  );
  const updated = await store.saveHandoff(approved, owner, approved.revision, {
    courseStart: "2026-12-10",
    pharmacistPhone: "9876543210",
    sharePhone: true,
  });
  assert.equal(updated.card.courseStart, "2026-12-10");
  assert.equal(updated.card.pharmacistPhone, "+919876543210");
  assert.equal((await store.getCard(approved.cardToken!))?.courseStart, "2026-12-10");
  assert.equal((await store.getCard(approved.cardToken!))?.pharmacistPhone, "+919876543210");
  const cleared = await store.saveHandoff(updated.draft, owner, updated.draft.revision, {
    courseStart: undefined,
    pharmacistPhone: "",
    sharePhone: false,
  });
  assert.equal(cleared.card.courseStart, undefined);
  assert.equal(cleared.card.pharmacistPhone, "");
  second.close();
  clock.mock.mockImplementation(() => start + WEEK);
  await assert.rejects(store.getDraft(d.id, owner), /expired/);
  assert.ok(await store.getCard(published.cardToken!));
  clock.mock.mockImplementation(() => publishAt + WEEK);
  assert.equal(await store.getCard(published.cardToken!), null);
});
