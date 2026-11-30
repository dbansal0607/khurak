"use client";
import { useCallback, useEffect, useReducer, useState } from "react";
import type { Card, PatientMedicine } from "@/lib/domain";
import { pick, type Language } from "@/lib/language";
import {
  defaultPreferences,
  futureClocks,
  occurrenceId,
  PatientJournal,
  upcomingReminders,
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
    const clocks = prefs.enabled
      ? futureClocks(card, start).filter((c) => !journal.taken(c.id))
      : [];
    const upcoming = upcomingReminders(clocks, prefs.cadence, start);
    // Only schedule the next wake-up. On resume, skip alerts whose delivery window has passed.
    const next = Math.min(
      upcoming[0]?.alarm ?? Infinity,
      start + 60000,
      card.expiresAt,
    );
    const timer = window.setTimeout(
      () => {
        const at = Date.now();
        const delivered = upcoming.filter(
          (r) => r.alarm === next && journal.claimReminder(r, at),
        );
        if (delivered.length) {
          setAlerts(delivered);
          if (journal.preferences().notifications) {
            try {
              if (
                typeof Notification === "undefined" ||
                Notification.permission !== "granted"
              )
                throw new Error();
              new Notification("Khurak", {
                body: pick(
                  language,
                  "Open your card to see your reminder.",
                  "अनुस्मारक देखने के लिए अपना कार्ड खोलें।",
                  "Reminder dekhne ke liye apna card kholein.",
                ),
                tag: "khurak-" + trackingId + "-" + next,
              });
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
      },
      Math.max(1, next - start),
    );
    return () => window.clearTimeout(timer);
  }, [card, journal, language, refresh, trackingId, version]);

  const prefs = journal?.preferences() ?? defaultPreferences;
  function prefer(changes: Partial<Preferences>) {
    if (!journal || Date.now() >= card.expiresAt) return;
    const next = { ...journal.preferences(), ...changes };
    if (!next.enabled) {
      next.notifications = false;
      setAlerts([]);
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
    return recorded;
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
    notice,
    alerts: prefs.enabled
      ? alerts.filter(
          (r) =>
            !journal?.taken(r.id) && now !== null && now - r.alarm < 5 * 60000,
        )
      : [],
    dismiss: () => setAlerts([]),
  };
}
