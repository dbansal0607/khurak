import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  careAction,
  caregiverAction,
  reviewedDeadline,
} from "../lib/caregiver";
import * as store from "../lib/store";
import { extractDemo } from "../lib/extraction";
import { samples } from "../lib/samples";
import { idleDemo, playDemo } from "../lib/reminder-demo";

test("private caregiver consent, verified local clock, unique alert, display receipt, cancellation and revocation", async (t) => {
  process.env.KHURAK_DATA_DIR = path.join(
    process.env.KHURAK_TEST_DIR!,
    "caregiver",
  );
  process.env.STORAGE_MODE = "local";
  const start = Date.UTC(2026, 10, 30, 10),
    now = Date.UTC(2026, 10, 30, 14, 30),
    due = now + 900000;
  t.mock.method(Date, "now", () => start);
  const db = await store.getDb();
  t.after(() => db.close());
  const owner = store.secret();
  let draft = await store.createDraft(owner, samples[4].text);
  draft = await store.saveExtraction(
    draft,
    owner,
    extractDemo(draft.transcript),
  );
  const review = draft.review!;
  review.rows[0].matched = true;
  draft = await store.confirmReview(draft, owner, draft.revision, review);
  const cardToken = draft.cardToken!,
    card = (await store.getCard(cardToken))!;
  const id = "2026-11-30/1/1",
    zone = "Asia/Kolkata";
  assert.ok(reviewedDeadline(card, id, due, zone, now));
  assert.ok(!reviewedDeadline(card, id, due, "UTC", now));
  assert.ok(!reviewedDeadline(card, id, due, zone, now - 1));
  assert.ok(!reviewedDeadline(card, id, due, zone, now + 31000));
  assert.ok(
    !careAction.safeParse({ action: "invite", cardToken, consent: false })
      .success,
  );
  const invite = await caregiverAction(
    { action: "invite", cardToken, consent: true },
    now,
  );
  const admin = invite.admin!,
    code = invite.invite!;
  assert.ok(
    !careAction.safeParse({ action: "accept", invite: code, consent: false })
      .success,
  );
  const request = {
    action: "request",
    admin,
    id,
    due,
    zone,
    unacknowledged: true,
  } as const;
  await assert.rejects(caregiverAction(request, now));
  const reader = (
    await caregiverAction(
      { action: "accept", invite: code, consent: true },
      now,
    )
  ).reader!;
  await assert.rejects(
    caregiverAction({ action: "accept", invite: code, consent: true }, now),
  );
  await assert.rejects(
    caregiverAction({ action: "inbox", reader: admin }, now),
  );
  await Promise.all([
    caregiverAction(request, now),
    caregiverAction(request, now),
  ]);
  const inbox = () => caregiverAction({ action: "inbox", reader }, now);
  assert.deepEqual((await inbox()).events, [{ id, due, status: "requested" }]);
  await caregiverAction({ action: "receipt", reader, id }, now);
  assert.deepEqual(
    (await caregiverAction({ action: "status", admin }, now)).events,
    [{ id, due, status: "displayed" }],
  );
  const tomorrow = now + 86400000;
  const next = { ...request, id: "2026-12-01/1/1", due: due + 86400000 };
  await caregiverAction({ action: "clear", admin, id: next.id }, tomorrow);
  await caregiverAction(next, tomorrow);
  assert.deepEqual(
    (await caregiverAction({ action: "inbox", reader }, tomorrow)).events,
    [],
  );
  await assert.rejects(
    caregiverAction({ action: "inbox", reader }, card.expiresAt),
  );
  await caregiverAction({ action: "revoke", key: reader }, now);
  await assert.rejects(inbox());
});
test("accelerated demo models two-party consent and stops once taken", () => {
  const advance = { type: "advance" } as const;
  for (const [patientConsent, caregiverConsent, ack, shown] of [
    [true, true, false, true],
    [true, true, true, false],
    [false, true, false, false],
    [true, false, false, false],
  ]) {
    let state = playDemo(idleDemo, {
      type: "start",
      patientConsent,
      caregiverConsent,
    });
    state = playDemo(state, advance);
    if (ack) state = playDemo(state, { type: "acknowledge" });
    state = playDemo(state, advance);
    assert.equal(state.caregiverExampleShown, shown);
    state = playDemo(state, { type: "take" });
    assert.equal(playDemo(state, advance), state);
  }
});
