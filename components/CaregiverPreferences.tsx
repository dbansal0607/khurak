"use client";
import { useEffect, useState } from "react";
import {
  caregiverRequest,
  type CareEvent,
  type PatientPair,
} from "@/lib/caregiver-client";
import { ui } from "@/lib/ui-copy";
import type { Language } from "@/lib/language";
export function CaregiverPreferences({
  cardToken,
  active,
  pair,
  onPair,
  language,
}: {
  cardToken: string;
  active: boolean;
  pair: PatientPair | null;
  onPair: (p: PatientPair | null) => void;
  language: Language;
}) {
  const t = ui(language),
    [label, setLabel] = useState(""),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const [status, setStatus] = useState<{
    accepted: boolean;
    events: CareEvent[];
  } | null>(null);
  const admin = pair?.admin;
  useEffect(() => {
    setStatus(null);
    if (!admin) return;
    const controller = new AbortController();
    async function poll() {
      try {
        if (document.visibilityState !== "visible") return;
        const data = await caregiverRequest<{
          accepted: boolean;
          events: CareEvent[];
        }>({ action: "status", admin }, controller.signal);
        if (!controller.signal.aborted) {
          setStatus(data);
          setError(false);
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void poll();
    const timer = setInterval(poll, 7000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [admin]);
  async function change() {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      if (pair) {
        await caregiverRequest({ action: "revoke", key: pair.admin });
        onPair(null);
        setConsent(false);
        setLabel("");
      } else if (active && consent) {
        const result = await caregiverRequest<{
          admin: string;
          invite: string;
        }>({ action: "invite", cardToken, consent: true });
        onPair({ ...result, label: label.trim() });
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="contacts">
      <summary>{t("Caregiver alerts")}</summary>
      <p>
        {t(
          "At 15 minutes before a dose, a caregiver can see an unacknowledged reminder in their private inbox while your card is open.",
        )}
      </p>
      {pair ? (
        <>
          {pair.label && <strong>{pair.label}</strong>}
          <p role="status">
            {status?.accepted
              ? t("Caregiver accepted")
              : t("Waiting for caregiver consent")}
          </p>
          {!status?.accepted && (
            <label>
              {t("Give this private invitation to your caregiver")}
              <input
                readOnly
                value={location.origin + "/caregiver#invite=" + pair.invite}
                onFocus={(e) => e.target.select()}
              />
            </label>
          )}
          {status?.events
            .filter((event) => event.due > 0)
            .slice(0, 3)
            .map((event) => (
              <p key={event.id}>
                {new Date(event.due).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                ·{" "}
                {event.status === "displayed"
                  ? t("Displayed in caregiver inbox")
                  : event.status === "cancelled"
                    ? t("Alert cancelled")
                    : t("Caregiver alert requested")}
              </p>
            ))}
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={change}
          >
            {t("Disconnect caregiver")}
          </button>
        </>
      ) : (
        <>
          <p>
            {t(
              "Use the 45-minute reminder sequence to enable caregiver alerts.",
            )}
          </p>
          <label>
            {t("Caregiver name or contact (optional, on this device)")}
            <input
              maxLength={80}
              autoComplete="off"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            {t(
              "I agree to share the due time and unacknowledged status with my chosen caregiver.",
            )}
          </label>
          <button
            type="button"
            disabled={!active || !consent || busy}
            className="secondary"
            onClick={change}
          >
            {t("Create private invitation")}
          </button>
        </>
      )}
      {error && (
        <p role="status">{t("Caregiver connection unavailable. Try again.")}</p>
      )}
    </details>
  );
}
