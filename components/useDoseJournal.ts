"use client";
import { useCallback, useEffect, useReducer, useState } from "react";
import type { Card, PatientMedicine } from "@/lib/domain";
import { caregiverRequest, type PatientPair } from "@/lib/caregiver-client";
import { pick, type Language } from "@/lib/language";
import {
  defaultPreferences,
  futureClocks,
  occurrenceId,
  upcomingReminders,
  PatientJournal,
  type Scheduled,
  withinTrackingWindow,
  type Preferences,
  type Reminder,
} from "@/lib/tracking";

export function useDoseJournal(
  card: Card,
  trackingId: string | undefined,
  language: Language,
) {
  const [journal, setJournal] = useState<PatientJournal | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [version, update] = useReducer((n: number) => n + 1, 0);
  const [alerts, setAlerts] = useState<Reminder[]>([]);
  const [notice, setNotice] = useState("");
  const refresh = useCallback(() => {
    setNow(Date.now());
    update();
  }, []);

  useEffect(() => {
    if (!trackingId) return;
    let storage: Storage | null = null;
    try {
      storage = window.localStorage;
    } catch {
      /* Page-only tracking remains available. */
    }
    const book = new PatientJournal(storage, trackingId, card.expiresAt);
    book.purgeExpired(Date.now());
    setJournal(book);
    refresh();
    const changed = (event: StorageEvent) => {
      if (book.matches(event.key)) refresh();
    };
    window.addEventListener("storage", changed);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("storage", changed);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [card.expiresAt, trackingId, refresh]);

  useEffect(() => {
    if (!journal) return;
    const start = Date.now();
    if (start >= card.expiresAt) {
      journal.purgeExpired(start);
      return;
    }
    const prefs = journal.preferences();
    const deliveryWindowStart = start - 5000;
    const clocks = prefs.enabled
      ? futureClocks(card, deliveryWindowStart).filter(
          (c) => !journal.taken(c.id),
        )
      : [];
    const upcoming = journal
      .schedule(clocks, prefs.cadence, deliveryWindowStart)
      .filter((r) => !journal.wasDisplayed(r));
    const care =
      journal.pair() && prefs.enabled && prefs.cadence === "advance45"
        ? upcomingReminders(clocks, "quarter", start).filter(
            (r) => r.offset === 15 && !journal.acknowledged(r.id),
          )
        : [];
    // Only schedule the next wake-up. On resume, skip alerts whose delivery window has passed.
    const next = Math.min(
      upcoming[0]?.alarm ?? Infinity,
      care[0]?.alarm ?? Infinity,
      start + 60000,
      card.expiresAt,
    );
    let disposed = false;
    async function wake() {
      if (!journal || disposed) return;
      const book = journal;
      const at = Date.now();
      const claim = () =>
        disposed
          ? []
          : upcoming.filter(
              (r) => r.alarm === next && book.claimReminder(r, at),
            );
      const delivered =
        upcoming.some((r) => r.alarm === next) && navigator.locks
          ? await navigator.locks.request(
              "khurak-reminder-" + trackingId,
              claim,
            )
          : claim();
      if (disposed) return;
      const pair = journal.pair();
      if (
        pair &&
        journal.preferences().enabled &&
        journal.preferences().cadence === "advance45"
      ) {
        for (const event of care.filter(
          (r) => r.alarm === next && at - r.alarm <= 30000,
        )) {
          if (journal.acknowledged(event.id) || journal.taken(event.id))
            continue;
          void caregiverRequest({
            action: "request",
            admin: pair.admin,
            id: event.id,
            due: event.at,
            zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            unacknowledged: true,
          }).catch(() => {});
        }
      }
      if (delivered.length) {
        setAlerts(delivered);
        if (journal.preferences().notifications) {
          try {
            if (
              typeof Notification === "undefined" ||
              Notification.permission !== "granted"
            )
              throw new Error();
            const time = new Date(delivered[0].at).toLocaleTimeString(
              language === "hi" ? "hi-IN" : "en-IN",
              { hour: "2-digit", minute: "2-digit" },
            );
            const shown = new Notification("Khurak", {
              body: pick(
                language,
                "A scheduled dose is due at " +
                  time +
                  ". Open your verified card.",
                "खुराक का समय " + time + " है। अपना जाँचा हुआ कार्ड देखें।",
                "Aapki dawai ka time " +
                  time +
                  " hai. Apna verified card dekhein.",
              ),
              tag: "khurak-" + trackingId + "-" + next,
            });
            shown.onclick = () => {
              window.focus();
              document
                .getElementById(
                  "dose-" + delivered[0].number + "-" + delivered[0].index,
                )
                ?.scrollIntoView();
            };
          } catch {
            journal.setPreferences({
              ...journal.preferences(),
              notifications: false,
            });
            setNotice(
              pick(
                language,
                "Device notifications are unavailable. In-app reminders are on.",
                "डिवाइस सूचनाएँ उपलब्ध नहीं हैं। कार्ड पर अनुस्मारक चालू हैं।",
                "Device notifications nahi mil rahi hain. Card par reminders chalu hain.",
              ),
            );
          }
        }
      }
      refresh();
    }
    const timer =
      next > start ? window.setTimeout(wake, next - start) : undefined;
    if (next <= start) void wake();
    return () => {
      disposed = true;
      window.clearTimeout(timer);
    };
  }, [card, journal, language, refresh, trackingId, version]);

  const prefs = journal?.preferences() ?? defaultPreferences;
  function prefer(changes: Partial<Preferences>) {
    if (!journal || Date.now() >= card.expiresAt) return;
    const next = { ...journal.preferences(), ...changes };
    if (!next.enabled) {
      next.notifications = false;
      setAlerts([]);
    }
    if ((!next.enabled || next.cadence !== "advance45") && journal.pair()) {
      const active = journal.pair()!;
      void caregiverRequest({ action: "revoke", key: active.admin })
        .then(() => {
          if (journal.pair()?.admin === active.admin) journal.setPair(null);
          refresh();
        })
        .catch(() =>
          setNotice(
            pick(
              language,
              "Caregiver inbox could not be disconnected. Retry Disconnect caregiver.",
              "देखभालकर्ता का इनबॉक्स अलग नहीं हुआ। दोबारा कोशिश करें।",
              "Caregiver inbox disconnect nahi hua. Dobara koshish karein.",
            ),
          ),
        );
    }
    journal.setPreferences(next);
    setNotice("");
    refresh();
  }
  function mark(
    medicine: PatientMedicine,
    index: number,
    checked: boolean,
    displayedDate: Date,
  ) {
    if (!journal) return false;
    let recorded = false;
    const at = Date.now();
    const id = occurrenceId(new Date(at), medicine.number, index);
    if (
      id === occurrenceId(displayedDate, medicine.number, index) &&
      withinTrackingWindow(card, medicine, at) &&
      medicine.instructions[index]?.section !== "prn"
    ) {
      if (checked) recorded = journal.mark(id, at);
      else journal.undo(id);
    }
    refresh();
    if (recorded) clearCare(id);
    return recorded;
  }
  function clearCare(id: string) {
    const pair = journal?.pair();
    if (pair)
      void caregiverRequest({ action: "clear", admin: pair.admin, id }).catch(
        () => {},
      );
  }
  function acknowledge(d: Scheduled) {
    journal?.acknowledge(d.id);
    clearCare(d.id);
    setAlerts((prev) => prev.filter((r) => r.id !== d.id));
    refresh();
  }
  function snooze(d: Scheduled) {
    journal?.snooze(d, Date.now());
    setAlerts((prev) => prev.filter((r) => r.id !== d.id));
    refresh();
  }
  function take(d: Scheduled) {
    if (
      journal &&
      Date.now() < card.expiresAt &&
      journal.mark(d.id, Date.now())
    ) {
      clearCare(d.id);
      refresh();
      return true;
    }
    return false;
  }
  function pairWith(p: PatientPair | null) {
    journal?.setPair(p);
    refresh();
  }
  async function toggleNotifications() {
    if (!journal?.preferences().enabled) return;
    if (journal.preferences().notifications) {
      prefer({ notifications: false });
      return;
    }
    try {
      if (typeof Notification === "undefined" || !window.isSecureContext)
        throw new Error();
      const permission =
        Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
      if (permission !== "granted") throw new Error();
      if (journal.preferences().enabled) prefer({ notifications: true });
    } catch {
      setNotice(
        pick(
          language,
          "Device permission is unavailable. Keep the card open for in-app reminders.",
          "डिवाइस की अनुमति उपलब्ध नहीं है। कार्ड पर अनुस्मारक के लिए इसे खुला रखें।",
          "Device ki permission nahi mili. In-app reminders ke liye card khula rakhein.",
        ),
      );
    }
  }
  return {
    journal,
    now,
    prefs,
    prefer,
    mark,
    toggleNotifications,
    acknowledge,
    snooze,
    take,
    pairWith,
    notice,
    alerts: prefs.enabled
      ? alerts.filter(
          (r) =>
            journal?.eligible(r) && now !== null && now - r.alarm < 5 * 60000,
        )
      : [],
    dismiss: () => setAlerts([]),
  };
}
