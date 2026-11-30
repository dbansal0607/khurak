"use client";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import type { Card } from "@/lib/domain";
import { ui } from "@/lib/ui-copy";
import type { Language } from "@/lib/language";
import {
  upcomingReminders,
  type Cadence,
  type futureClocks,
} from "@/lib/tracking";
import type { useDoseJournal } from "./useDoseJournal";
import styles from "./Wallet.module.css";

type Props = {
  card: Card;
  state: ReturnType<typeof useDoseJournal>;
  language: Language;
  clocks: ReturnType<typeof futureClocks>;
};

export function ReminderPanel({ card, state, language, clocks }: Props) {
  const t = ui(language);
  const [demo, setDemo] = useState<number | null>(null);
  useEffect(() => {
    if (demo === null || demo >= 3) return;
    const timer = setTimeout(() => setDemo(demo + 1), 1800);
    return () => clearTimeout(timer);
  }, [demo]);

  if (
    !card.medicines.some((m) =>
      m.instructions.some((d) => d.section === "clock"),
    )
  )
    return null;
  const { prefs, prefer } = state;
  const events = upcomingReminders(clocks, prefs.cadence, state.now ?? 0).slice(
    0,
    4,
  );
  const fmt = new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return (
    <section className={styles.reminders}>
      <h3>
        <Bell aria-hidden="true" />
        {t("Dose reminders")}
      </h3>
      <p>
        {t(
          "Keep this page open. Reminders follow the reviewed clock times on this device.",
        )}
      </p>
      <label>
        <input
          type="checkbox"
          checked={prefs.enabled}
          onChange={(e) => prefer({ enabled: e.target.checked })}
        />
        {t("Enable in-app reminders")}
      </label>
      {prefs.enabled && (
        <>
          <label>
            {t("When to remind me")}
            <select
              value={prefs.cadence}
              onChange={(e) => prefer({ cadence: e.target.value as Cadence })}
            >
              <option value="at">{t("At the dose time")}</option>
              <option value="five">
                {t("5 minutes before and at dose time")}
              </option>
              <option value="quarter">
                {t("15, 10, 5 minutes before and at dose time")}
              </option>
            </select>
          </label>
          <button
            className="secondary"
            type="button"
            aria-pressed={prefs.notifications}
            onClick={state.toggleNotifications}
          >
            {prefs.notifications
              ? t("Turn off device notifications")
              : t("Enable device notifications")}
          </button>
          {state.notice && <p role="status">{state.notice}</p>}
          <h4>{t("Upcoming reminders")}</h4>
          {events.length ? (
            <ul>
              {events.map((r) => (
                <li key={r.id + "/" + r.offset}>
                  {fmt.format(r.alarm)} ·{" "}
                  {card.medicines.find((m) => m.number === r.number)?.name}
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("No upcoming reminders on this card.")}</p>
          )}
        </>
      )}
      <details
        onToggle={(e) => {
          if (!e.currentTarget.open) setDemo(null);
        }}
      >
        <summary>{t("Try a reminder demonstration")}</summary>
        <p>
          {t(
            "A fictional 14:00 dose, fast-forwarded. Your records and settings stay private.",
          )}
        </p>
        <button
          className="secondary"
          onClick={() => setDemo(demo !== null && demo < 3 ? null : 0)}
        >
          {demo !== null && demo < 3 ? t("Stop demo") : t("Play demo")}
        </button>
        {demo !== null && (
          <p role="status">
            {t("Demo reminder")} · {["13:45", "13:50", "13:55", "14:00"][demo]}
          </p>
        )}
      </details>
    </section>
  );
}
