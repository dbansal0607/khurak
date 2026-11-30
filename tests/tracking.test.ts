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
  return { ...card, courseStart: "2026-11-28", createdAt: start };
}
test("clock reminders skip past times, courses, expiry and non-clock occurrences", () => {
  const card = fixture();
  const clocks = futureClocks(card, start);
  assert.equal(clocks.length, 3);
  const events = upcomingReminders(clocks, "advance45", start);
  assert.deepEqual(
    events
      .slice(0, 4)
      .map((r) => [
        new Date(r.alarm).getHours(),
        new Date(r.alarm).getMinutes(),
      ]),
    [
      [13, 15],
      [13, 30],
      [13, 45],
      [14, 0],
    ],
  );
  assert.ok(
    upcomingReminders(clocks, "advance45", events[1].alarm).every(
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
  const events = upcomingReminders([clock], "advance45", start);
  assert.equal(journal.claimReminder(events[0], events[0].alarm), false);
  journal.setPreferences({
    enabled: true,
    cadence: "advance45",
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
test("awareness, snooze and consumption share occurrence state across the reminder stages", () => {
  const card = fixture(),
    journal = new PatientJournal(null, "local", card.expiresAt);
  const dose = futureClocks(card, start)[0];
  const [first, second, third, due] = upcomingReminders(
    [dose],
    "advance45",
    start,
  );
  journal.setPreferences({
    enabled: true,
    cadence: "advance45",
    notifications: false,
  });
  journal.snooze(dose, first.alarm + 60000);
  const timeline = journal.schedule([dose], "advance45", first.alarm + 60000);
  assert.equal(timeline[0].alarm, second.alarm + 60000);
  assert.equal(timeline[0].offset, -1);
  assert.equal(journal.claimReminder(second, second.alarm), false);
  assert.ok(journal.claimReminder(timeline[0], timeline[0].alarm));
  journal.acknowledge(dose.id);
  assert.equal(journal.taken(dose.id), null);
  assert.equal(journal.claimReminder(third, third.alarm), false);
  assert.ok(journal.claimReminder(due, due.alarm));
  journal.mark(dose.id, due.at);
  assert.deepEqual(journal.schedule([dose], "advance45", start), []);
});
test("course dates and explicitly configured reminders control named slots", () => {
  const c = fixture(),
    m = c.medicines[0];
  c.courseStart = "";
  assert.deepEqual(futureClocks(c, start), []);
  c.courseStart = "2026-11-29";
  m.instructions = [
    { ...m.instructions[0], section: "night", time: "", reminderTime: "00:15" },
  ];
  const [next] = futureClocks(c, start);
  assert.equal(new Date(next.at).getDate(), 29);
  assert.equal(
    new Date(upcomingReminders([next], "advance45", start)[0].alarm).getDate(),
    28,
  );
  delete m.instructions[0].reminderTime;
  assert.deepEqual(futureClocks(c, start), []);
});
