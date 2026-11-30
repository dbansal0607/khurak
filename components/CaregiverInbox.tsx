"use client";
import { useEffect, useState } from "react";
import { caregiverRequest, type CareEvent } from "@/lib/caregiver-client";
import { languageOf, type Language } from "@/lib/language";
import { ui, languageLabels } from "@/lib/ui-copy";
export function CaregiverInbox() {
  const [language, setLanguage] = useState<Language>("hi"),
    t = ui(language);
  const [key, setKey] = useState(""),
    [member, setMember] = useState(false),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false),
    [events, setEvents] = useState<CareEvent[]>([]);
  useEffect(() => {
    function read() {
      const params = new URLSearchParams(location.hash.slice(1));
      setMember(params.has("inbox"));
      setKey(params.get("inbox") || params.get("invite") || "");
      setEvents([]);
      setConsent(false);
    }
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  useEffect(() => {
    if (!key || !member) return;
    const ctrl = new AbortController();
    let working = false;
    async function poll() {
      if (working || document.visibilityState !== "visible") return;
      working = true;
      try {
        const data = await caregiverRequest<{ events: CareEvent[] }>(
          { action: "inbox", reader: key },
          ctrl.signal,
        );
        if (!ctrl.signal.aborted) {
          setEvents(data.events);
          setError(false);
        }
      } catch {
        if (!ctrl.signal.aborted) {
          setError(true);
          setEvents([]);
        }
      } finally {
        working = false;
      }
    }
    void poll();
    const timer = setInterval(poll, 5000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      ctrl.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [key, member]);
  useEffect(() => {
    if (!member || document.visibilityState !== "visible") return;
    const ctrl = new AbortController();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && document.visibilityState === "visible") {
          const id = (entry.target as HTMLElement).dataset.event;
          if (id) {
            observer.unobserve(entry.target);
            void caregiverRequest(
              { action: "receipt", id, reader: key },
              ctrl.signal,
            ).catch(() => {});
          }
        }
      }
    });
    document
      .querySelectorAll("[data-event]")
      .forEach((el) => observer.observe(el));
    return () => {
      ctrl.abort();
      observer.disconnect();
    };
  }, [events, member, key]);
  async function act() {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      if (member) {
        await caregiverRequest({ action: "revoke", key });
        location.hash = "";
      } else if (consent) {
        const { reader } = await caregiverRequest<{ reader: string }>({
          action: "accept",
          invite: key,
          consent: true,
        });
        history.replaceState(null, "", "#inbox=" + reader);
        setKey(reader);
        setMember(true);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="patient-page">
      <section className="panel">
        <label>
          {t("Interface language")}
          <select
            value={language}
            onChange={(e) => setLanguage(languageOf(e.target.value))}
          >
            {Object.entries(languageLabels).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <h1>{t("Caregiver inbox")}</h1>
        {!key ? (
          <p>{t("Open your private caregiver invitation.")}</p>
        ) : member ? (
          <>
            <p>{t("Keep this inbox open for updates.")}</p>
            {events.length === 0 && <p>{t("No upcoming caregiver alerts.")}</p>}
            {events.map((event) => (
              <p
                key={event.id}
                data-event={event.status === "requested" ? event.id : undefined}
              >
                {t("A scheduled dose is due at")}{" "}
                {new Date(event.due).toLocaleTimeString(
                  language === "hi" ? "hi-IN" : "en-IN",
                  { hour: "2-digit", minute: "2-digit" },
                )}
                .{" "}
                {t(
                  "The upcoming reminder was unacknowledged. Please check in if appropriate.",
                )}
              </p>
            ))}
            <button className="secondary" disabled={busy} onClick={act}>
              {t("Disconnect caregiver")}
            </button>
          </>
        ) : (
          <>
            <label>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              {t("I agree to receive upcoming reminder alerts in this inbox.")}
            </label>
            <button
              className="primary"
              disabled={!consent || busy}
              onClick={act}
            >
              {t("Accept invitation")}
            </button>
          </>
        )}
        {error && (
          <p role="status">
            {t("Caregiver connection unavailable. Try again.")}
          </p>
        )}
      </section>
    </main>
  );
}
