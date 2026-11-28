import test from "node:test";
import assert from "node:assert/strict";
import { extractDemo } from "../lib/extraction";
import { makeCard, WEEK } from "../lib/domain";
import { samples } from "../lib/samples";
import {
  futureClocks,
  occurrenceId,
  PatientJournal,
  upcomingReminders,
  withinTrackingWindow,
} from "../lib/tracking";

const start = new Date(2026, 10, 28, 12).getTime();
function fixture() {
  const { rows } = extractDemo(samples[4].text);
  rows[0].days = "2";
  rows[0].occurrences[1].time = "14:00";
  const card = makeCard(
    { rows, pharmacistPhone: "", sharePhone: false },
    "demo",
    start + WEEK,
  );
  return { ...card, createdAt: start };
}
test("clock reminders skip past times, courses, expiry and non-clock occurrences", () => {
  const card = fixture();
  const clocks = futureClocks(card, start);
  assert.equal(clocks.length, 3);
  const events = upcomingReminders(clocks, "quarter", start);
  assert.deepEqual(
    events
      .slice(0, 4)
      .map((r) => [
        new Date(r.alarm).getHours(),
        new Date(r.alarm).getMinutes(),
      ]),
    [
      [13, 45],
      [13, 50],
      [13, 55],
      [14, 0],
    ],
  );
  assert.ok(
    upcomingReminders(clocks, "quarter", events[1].alarm).every(
      (r) => r.alarm > events[1].alarm,
    ),
  );
  assert.equal(
    withinTrackingWindow(card, card.medicines[0], start + 2 * 86400000),
    false,
  );
  card.medicines[0].instructions[0].section = "prn";
  card.medicines[0].instructions[1].section = "night";
  assert.deepEqual(futureClocks(card, start), []);
});
test("dose journal preserves first self-report, undo, independent days and reminder cancellation", () => {
  const card = fixture();
  const journal = new PatientJournal(null, "fictional-key", card.expiresAt);
  const clock = futureClocks(card, start)[0];
  const events = upcomingReminders([clock], "quarter", start);
  assert.equal(journal.claimReminder(events[0], events[0].alarm), false);
  journal.setPreferences({
    enabled: true,
    cadence: "quarter",
    notifications: false,
  });
  assert.equal(journal.claimReminder(events[0], events[0].alarm), true);
  assert.equal(journal.claimReminder(events[0], events[0].alarm), false);
  assert.equal(journal.mark(clock.id, start), true);
  assert.equal(journal.mark(clock.id, start + 1), false);
  assert.equal(journal.taken(clock.id), start);
  assert.equal(journal.claimReminder(events[1], events[1].alarm), false);
  const tomorrow = occurrenceId(
    new Date(start + 86400000),
    clock.number,
    clock.index,
  );
  assert.equal(journal.taken(tomorrow), null);
  journal.undo(clock.id);
  assert.equal(
    journal.claimReminder(events[2], events[2].alarm + 60000),
    false,
  );
  assert.equal(journal.claimReminder(events[3], events[3].alarm), true);
  journal.purgeExpired(card.expiresAt);
  assert.equal(journal.taken(clock.id), null);
});
