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
        {t("Dose reminders", "खुराक के अनुस्मारक", "Dose reminders")}
      </h3>
      <p>
        {t(
          "Keep this page open. Reminders follow the reviewed clock times on this device.",
          "पेज खुला रखें। अनुस्मारक इस डिवाइस पर जाँचे हुए समय पर मिलते हैं।",
          "Page khula rakhein. Reminders is device par jaanche hue samay par milte hain.",
        )}
      </p>
      <label>
        <input
          type="checkbox"
          checked={prefs.enabled}
          onChange={(e) => prefer({ enabled: e.target.checked })}
        />
        {t(
          "Enable in-app reminders",
          "कार्ड पर अनुस्मारक चालू करें",
          "Card par reminders chalu karein",
        )}
      </label>
      {prefs.enabled && (
        <>
          <label>
            {t("When to remind me", "कब याद दिलाएँ", "Kab yaad dilaayein")}
            <select
              value={prefs.cadence}
              onChange={(e) => prefer({ cadence: e.target.value as Cadence })}
            >
              <option value="at">
                {t("At the dose time", "तय समय पर", "Tay samay par")}
              </option>
              <option value="five">
                {t(
                  "5 minutes before and at dose time",
                  "5 मिनट पहले और तय समय पर",
                  "5 minute pehle aur tay samay par",
                )}
              </option>
              <option value="quarter">
                {t(
                  "15, 10, 5 minutes before and at dose time",
                  "15, 10, 5 मिनट पहले और तय समय पर",
                  "15, 10, 5 minute pehle aur tay samay par",
                )}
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
              ? t(
                  "Turn off device notifications",
                  "डिवाइस सूचनाएँ बंद करें",
                  "Device notifications band karein",
                )
              : t(
                  "Enable device notifications",
                  "डिवाइस सूचनाएँ चालू करें",
                  "Device notifications chalu karein",
                )}
          </button>
          {state.notice && <p role="status">{state.notice}</p>}
          <h4>
            {t(
              "Upcoming reminders",
              "आने वाले अनुस्मारक",
              "Aane wale reminders",
            )}
          </h4>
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
            <p>
              {t(
                "No upcoming reminders on this card.",
                "इस कार्ड पर कोई अगला अनुस्मारक नहीं है।",
                "Is card par koi agla reminder nahi hai.",
              )}
            </p>
          )}
        </>
      )}
      <details
        onToggle={(e) => {
          if (!e.currentTarget.open) setDemo(null);
        }}
      >
        <summary>
          {t(
            "Try a reminder demonstration",
            "अनुस्मारक का डेमो देखें",
            "Reminder ka demo dekhein",
          )}
        </summary>
        <p>
          {t(
            "A fictional 14:00 dose, fast-forwarded. Your records and settings stay private.",
            "काल्पनिक 14:00 बजे की खुराक का तेज़ डेमो। आपके रिकॉर्ड अलग रहते हैं।",
            "Kalpanik 14:00 ki dose ka tez demo. Aapke records alag rehte hain.",
          )}
        </p>
        <button
          className="secondary"
          onClick={() => setDemo(demo !== null && demo < 3 ? null : 0)}
        >
          {demo !== null && demo < 3
            ? t("Stop demo", "डेमो रोकें", "Demo rokein")
            : t("Play demo", "डेमो चलाएँ", "Demo chalaayein")}
        </button>
        {demo !== null && (
          <p role="status">
            {t("Demo reminder", "डेमो अनुस्मारक", "Demo reminder")} ·{" "}
            {["13:45", "13:50", "13:55", "14:00"][demo]}
          </p>
        )}
      </details>
    </section>
  );
}
