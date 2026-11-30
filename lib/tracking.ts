import { clockPattern, type Card, type PatientMedicine } from "./domain";

export const reminderOffsets = {
  at: [0],
  quarter: [15, 0],
  advance45: [45, 30, 15, 0],
} as const;
export type Cadence = keyof typeof reminderOffsets;
export type Preferences = {
  enabled: boolean;
  cadence: Cadence;
  notifications: boolean;
};
export const defaultPreferences: Preferences = {
  enabled: false,
  cadence: "at",
  notifications: false,
};

function calendarNumber(value: Date) {
  return (
    Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()) / 86400000
  );
}
export function localDate(value: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return [
    value.getFullYear(),
    pad(value.getMonth() + 1),
    pad(value.getDate()),
  ].join("-");
}
export function occurrenceId(date: Date, number: number, index: number) {
  return [localDate(date), number, index].join("/");
}
export function withinTrackingWindow(
  card: Card,
  medicine: PatientMedicine,
  at: number,
) {
  if (!card.createdAt || at < card.createdAt || at >= card.expiresAt)
    return false;
  if (!card.courseStart) return !medicine.days;
  const day =
    calendarNumber(new Date(at)) -
    Date.parse(card.courseStart + "T00:00:00Z") / 86400000;
  return day >= 0 && (!medicine.days || day < Number(medicine.days));
}

export type Scheduled = {
  id: string;
  at: number;
  number: number;
  index: number;
};
export type Reminder = Scheduled & { alarm: number; offset: number };

export function futureClocks(card: Card, now: number): Scheduled[] {
  if (!card.createdAt || now >= card.expiresAt) return [];
  const clocks: Scheduled[] = [];
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  for (
    let n = 0;
    n < 8 && day.getTime() < card.expiresAt;
    n++, day.setDate(day.getDate() + 1)
  ) {
    for (const medicine of card.medicines) {
      medicine.instructions.forEach((dose, index) => {
        const time = dose.section === "clock" ? dose.time : dose.reminderTime;
        if (dose.section === "prn" || !time || !clockPattern.test(time)) return;
        const [hour, minute] = time.split(":").map(Number);
        const at = new Date(day);
        at.setHours(hour, minute, 0, 0);
        // A spring-forward gap has no such local time on this date.
        if (
          at.getHours() !== hour ||
          at.getMinutes() !== minute ||
          at.getTime() < now ||
          !withinTrackingWindow(card, medicine, at.getTime())
        )
          return;
        clocks.push({
          id: occurrenceId(day, medicine.number, index),
          at: at.getTime(),
          number: medicine.number,
          index,
        });
      });
    }
  }
  return clocks.sort(
    (a, b) => a.at - b.at || a.number - b.number || a.index - b.index,
  );
}

export function upcomingReminders(
  clocks: Scheduled[],
  cadence: Cadence,
  now: number,
): Reminder[] {
  return clocks
    .flatMap((dose) =>
      reminderOffsets[cadence].map((offset) => ({
        ...dose,
        offset,
        alarm: dose.at - offset * 60000,
      })),
    )
    .filter((r) => r.alarm > now)
    .sort((a, b) => a.alarm - b.alarm || a.number - b.number);
}

const namespace = "khurak:patient:v1:";
type BrowserStore = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem" | "length" | "key"
>;

// Independent keys keep an update in one tab from overwriting a different dose in another.
export class PatientJournal {
  private readonly prefix: string;
  private readonly memory = new Map<string, string>();
  constructor(
    private storage: BrowserStore | null,
    trackingId: string,
    private expiresAt: number,
  ) {
    this.prefix = namespace + expiresAt + ":" + trackingId + ":";
  }
  matches(key: string | null) {
    return key === null || key.startsWith(this.prefix);
  }
  get persistent() {
    return this.storage !== null;
  }
  purgeExpired(now: number) {
    if (now >= this.expiresAt) this.memory.clear();
    try {
      const store = this.storage;
      if (!store) return;
      for (let i = store.length - 1; i >= 0; i--) {
        const key = store.key(i);
        if (
          key?.startsWith(namespace) &&
          Number(key.slice(namespace.length).split(":")[0]) <= now
        )
          store.removeItem(key);
      }
    } catch {
      this.storage = null;
    }
  }
  private get(key: string) {
    try {
      if (this.storage) {
        const value = this.storage.getItem(this.prefix + key);
        if (value === null) this.memory.delete(key);
        else this.memory.set(key, value);
        return value;
      }
    } catch {
      this.storage = null;
    }
    return this.memory.get(key) ?? null;
  }
  private put(key: string, value: string | null) {
    if (value === null) this.memory.delete(key);
    else this.memory.set(key, value);
    try {
      if (value === null) this.storage?.removeItem(this.prefix + key);
      else this.storage?.setItem(this.prefix + key, value);
    } catch {
      this.storage = null;
    }
  }
  preferences(): Preferences {
    try {
      const raw = JSON.parse(this.get("preferences") || "{}");
      if (
        raw &&
        typeof raw.enabled === "boolean" &&
        Object.hasOwn(reminderOffsets, raw.cadence)
      )
        return {
          enabled: raw.enabled,
          cadence: raw.cadence,
          notifications: raw.notifications === true,
        };
    } catch {
      /* An invalid local preference reverts to opt-out. */
    }
    return { ...defaultPreferences };
  }
  setPreferences(value: Preferences) {
    this.put("preferences", JSON.stringify(value));
  }
  taken(id: string) {
    const value = Number(this.get("taken:" + id));
    return Number.isFinite(value) && value > 0 && value < this.expiresAt
      ? value
      : null;
  }
  mark(id: string, at: number) {
    if (at >= this.expiresAt || this.taken(id) !== null) return false;
    this.put("taken:" + id, String(at));
    return true;
  }
  undo(id: string) {
    this.put("taken:" + id, null);
  }
  pair(): { admin: string; invite: string; label: string } | null {
    try {
      const p = JSON.parse(this.get("caregiver") || "null");
      return p &&
        typeof p.admin === "string" &&
        typeof p.invite === "string" &&
        typeof p.label === "string"
        ? p
        : null;
    } catch {
      return null;
    }
  }
  setPair(pair: ReturnType<PatientJournal["pair"]>) {
    this.put("caregiver", pair ? JSON.stringify(pair) : null);
  }
  acknowledged(id: string) {
    return !!this.get("aware:" + id);
  }
  acknowledge(id: string) {
    this.put("aware:" + id, "1");
    this.put("snooze:" + id, null);
  }
  snooze(dose: Scheduled, now: number) {
    if (this.taken(dose.id) || now >= dose.at) return;
    this.put("snooze:" + dose.id, String(Math.min(dose.at, now + 15 * 60000)));
  }
  eligible(r: Reminder) {
    return (
      !this.taken(r.id) &&
      (r.offset === 0 ||
        (!this.acknowledged(r.id) &&
          r.alarm >= Number(this.get("snooze:" + r.id) || 0)))
    );
  }
  schedule(clocks: Scheduled[], cadence: Cadence, now: number) {
    const regular = upcomingReminders(clocks, cadence, now).filter((r) =>
      this.eligible(r),
    );
    for (const c of clocks) {
      const alarm = Number(this.get("snooze:" + c.id));
      if (
        alarm > now &&
        alarm < c.at &&
        !regular.some((r) => r.id === c.id && r.alarm === alarm) &&
        !this.acknowledged(c.id) &&
        !this.taken(c.id)
      )
        regular.push({ ...c, alarm, offset: -1 });
    }
    return regular.sort((a, b) => a.alarm - b.alarm);
  }
  wasDisplayed(reminder: Reminder) {
    return !!this.get("alert:" + reminder.id + "/" + reminder.alarm);
  }
  claimReminder(reminder: Reminder, now: number) {
    const key = "alert:" + reminder.id + "/" + reminder.alarm;
    const prefs = this.preferences();
    if (
      now >= this.expiresAt ||
      now < reminder.alarm ||
      now - reminder.alarm > 5000 ||
      !prefs.enabled ||
      (reminder.offset === -1
        ? Number(this.get("snooze:" + reminder.id)) !== reminder.alarm
        : !reminderOffsets[prefs.cadence].some((v) => v === reminder.offset)) ||
      !this.eligible(reminder) ||
      this.get(key)
    )
      return false;
    this.put(key, "1");
    return true;
  }
}
