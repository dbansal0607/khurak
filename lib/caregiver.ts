import { z } from "zod";
import { AppError } from "./errors";
import { digest, secret, getCard, getDb, quota } from "./store";
import { courseCalendarDay } from "./course-calendar";
import type { Card } from "./domain";

const credential = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const occurrence = z.string().regex(/^\d{4}-\d{2}-\d{2}\/[1-6]\/\d{1,2}$/);
export const careAction = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("invite"),
    cardToken: credential,
    consent: z.literal(true),
  }),
  z.strictObject({
    action: z.literal("accept"),
    invite: credential,
    consent: z.literal(true),
  }),
  z.strictObject({ action: z.literal("status"), admin: credential }),
  z.strictObject({
    action: z.literal("request"),
    admin: credential,
    id: occurrence,
    due: z.number().int().positive(),
    zone: z.string().min(1).max(80),
    unacknowledged: z.literal(true),
  }),
  z.strictObject({
    action: z.literal("clear"),
    admin: credential,
    id: occurrence,
  }),
  z.strictObject({ action: z.literal("inbox"), reader: credential }),
  z.strictObject({
    action: z.literal("receipt"),
    reader: credential,
    id: occurrence,
  }),
  z.strictObject({ action: z.literal("revoke"), key: credential }),
]);
const unavailable = () =>
  new AppError(404, "UNAVAILABLE", "Invitation or session unavailable.");
export function reviewedDeadline(
  card: Card,
  id: string,
  due: number,
  zone: string,
  now: number,
) {
  if (
    now < due - 15 * 60000 ||
    now > due - 15 * 60000 + 30000 ||
    !card.createdAt ||
    due < card.createdAt ||
    due >= card.expiresAt
  )
    return false;
  const [day, num, index] = id.split("/");
  const medicine = card.medicines.find((m) => m.number === Number(num)),
    dose = medicine?.instructions[Number(index)];
  if (!medicine || !dose || dose.section === "prn") return false;
  const clock = dose.section === "clock" ? dose.time : dose.reminderTime;
  if (!clock) return false;
  let parts: Map<string, string>;
  try {
    parts = new Map(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      })
        .formatToParts(due)
        .map((p) => [p.type, p.value]),
    );
  } catch {
    return false;
  }
  if (
    day !==
      [parts.get("year"), parts.get("month"), parts.get("day")].join("-") ||
    clock !== parts.get("hour") + ":" + parts.get("minute") ||
    parts.get("second") !== "00" ||
    due % 1000 !== 0
  )
    return false;
  if (!card.courseStart) return !medicine.days;
  const elapsed = courseCalendarDay(day) - courseCalendarDay(card.courseStart);
  return elapsed >= 0 && (!medicine.days || elapsed < Number(medicine.days));
}
export async function caregiverAction(
  input: z.infer<typeof careAction>,
  now = Date.now(),
) {
  const db = await getDb();
  if (input.action === "invite") {
    const card = await getCard(input.cardToken);
    if (!card) throw unavailable();
    await quota("care-invite", input.cardToken, 6, 3600000);
    const admin = secret(),
      invite = secret();
    await db.execute({
      sql: "INSERT INTO care_pairs(admin,invite,card,expires) VALUES(?,?,?,?)",
      args: [digest(admin), digest(invite), input.cardToken, card.expiresAt],
    });
    return { admin, invite };
  }
  if (input.action === "accept") {
    const reader = secret();
    const result = await db.execute({
      sql: "UPDATE care_pairs SET invite=NULL,reader=? WHERE invite=? AND reader IS NULL AND expires>?",
      args: [digest(reader), digest(input.invite), now],
    });
    if (!result.rowsAffected) throw unavailable();
    return { reader };
  }
  if (input.action === "revoke") {
    const key = digest(input.key);
    await db.batch(
      [
        {
          sql: "DELETE FROM care_events WHERE pair IN (SELECT admin FROM care_pairs WHERE admin=? OR reader=?)",
          args: [key, key],
        },
        {
          sql: "DELETE FROM care_pairs WHERE admin=? OR reader=?",
          args: [key, key],
        },
      ],
      "write",
    );
    return { ok: true };
  }
  const patient = "admin" in input;
  const key = digest(patient ? input.admin : input.reader);
  const result = await db.execute({
    sql:
      "SELECT admin,reader,card,expires FROM care_pairs WHERE " +
      (patient ? "admin" : "reader") +
      "=? AND expires>?",
    args: [key, now],
  });
  const pair = result.rows[0];
  if (!pair) throw unavailable();
  const admin = String(pair.admin);
  if (input.action === "status" || input.action === "inbox") {
    const events = await db.execute({
      sql:
        "SELECT id,due,status FROM care_events WHERE pair=? AND expires>? " +
        (patient ? "" : "AND due>? AND status!='cancelled' ") +
        "ORDER BY due DESC LIMIT 12",
      args: patient ? [admin, now] : [admin, now, now],
    });
    return {
      accepted: !!pair.reader,
      events: events.rows.map((r) => ({
        id: String(r.id),
        due: Number(r.due),
        status: String(r.status),
      })),
    };
  }
  if (input.action === "request") {
    const card = await getCard(String(pair.card));
    if (
      !pair.reader ||
      !card ||
      !reviewedDeadline(card, input.id, input.due, input.zone, now)
    )
      throw new AppError(
        409,
        "NOT_ELIGIBLE",
        "Caregiver alert unavailable for this occurrence.",
      );
    await db.execute({
      sql: "INSERT OR IGNORE INTO care_events(pair,id,due,status,expires) SELECT admin,?,?,'requested',expires FROM care_pairs WHERE admin=? AND reader IS NOT NULL AND expires>?",
      args: [input.id, input.due, admin, now],
    });
  } else if (input.action === "clear") {
    // A cancellation tombstone prevents an earlier in-flight request from recreating an alert.
    await db.execute({
      sql: "INSERT INTO care_events(pair,id,due,status,expires) SELECT admin,?,0,'cancelled',expires FROM care_pairs WHERE admin=? AND expires>? ON CONFLICT(pair,id) DO UPDATE SET status='cancelled' WHERE status='requested'",
      args: [input.id, admin, now],
    });
  } else {
    await db.execute({
      sql: "UPDATE care_events SET status='displayed' WHERE pair=? AND id=? AND status='requested' AND due>?",
      args: [admin, input.id, now],
    });
  }
  return { ok: true };
}
