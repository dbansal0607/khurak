"use client";
import { ReminderDemo } from "./ReminderDemo";
import { CaregiverPreferences } from "./CaregiverPreferences";
import { Bell } from "lucide-react";
import type { Card } from "@/lib/domain";
import { ui } from "@/lib/ui-copy";
import type { Language } from "@/lib/language";
import { type Cadence, type futureClocks } from "@/lib/tracking";
import type { useDoseJournal } from "./useDoseJournal";
import styles from "./Wallet.module.css";

type Props = {
  card: Card;
  cardToken?: string;
  state: ReturnType<typeof useDoseJournal>;
  language: Language;
  clocks: ReturnType<typeof futureClocks>;
};

export function ReminderPanel({
  card,
  state,
  language,
  clocks,
  cardToken,
}: Props) {
  const t = ui(language);
  if (
    !card.medicines.some((m) =>
      m.instructions.some((d) => d.section === "clock" || !!d.reminderTime),
    )
  )
    return null;
  const { prefs, prefer } = state;
  const events =
    state.journal
      ?.schedule(clocks, prefs.cadence, state.now ?? 0)
      .slice(0, 4) ?? [];
  const next = clocks[0];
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
      {next && state.now !== null && (
        <p>
          <strong>{fmt.format(next.at)}</strong> ·{" "}
          {Math.max(0, Math.ceil((next.at - state.now) / 60000))}{" "}
          {t("minutes remaining")} ·{" "}
          {state.journal?.acknowledged(next.id)
            ? t("Reminder acknowledged")
            : t("Upcoming")}
        </p>
      )}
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
              <option value="advance45">
                {t("Every 15 minutes from 45 minutes before the dose")}
              </option>
              <option value="quarter">
                {t("15 minutes before and at dose time")}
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
          <small>
            {t("Device notifications")} ·{" "}
            {typeof Notification === "undefined"
              ? t("Unavailable")
              : Notification.permission === "granted"
                ? t("Permission granted")
                : Notification.permission === "denied"
                  ? t("Permission denied")
                  : t("Permission not granted")}
          </small>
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
      {cardToken && (
        <CaregiverPreferences
          cardToken={cardToken}
          active={prefs.enabled && prefs.cadence === "advance45"}
          pair={state.journal?.pair() ?? null}
          onPair={state.pairWith}
          language={language}
        />
      )}
      <ReminderDemo language={language} />
    </section>
  );
}
