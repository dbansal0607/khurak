"use client";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Printer, Copy, Send, ExternalLink } from "lucide-react";
import type { Card } from "@/lib/domain";
import { languageOf, type Language } from "@/lib/language";
import { ui } from "@/lib/ui-copy";
import { publicCardUrl, whatsappUrl } from "@/lib/sharing";
import { Workspace } from "./Workspace";
import { Marker, PatientCard } from "./PatientCard";
import { MedicinePlanner } from "./MedicinePlanner";
import { isCourseDate, trackerRows, trackingPeriods, type TrackingPeriod } from "@/lib/course-calendar";
import { patientCopy } from "./patient-copy";
import { useContacts } from "./ContactContext";

export function Handoff({
  card,
  url,
  draftId,
  interfaceLanguage,
}: {
  card: Card;
  url: string;
  draftId: string;
  interfaceLanguage?: Language;
}) {
  const contacts = useContacts();
  const patientLanguage = languageOf(card.locale);
  const language = interfaceLanguage ?? patientLanguage;
  const t = ui(language);
  const [patient, setPatient] = useState(
    contacts.draftId === draftId ? contacts.patient : "",
  );
  const [message, setMessage] = useState("");
  const linkField = useRef<HTMLInputElement>(null);
  const [printMode, setPrintMode] = useState<"labels" | "tracker">("labels");
  const {timed} = trackerRows(card.medicines);
  const longest = Math.max(0,...timed.map(row => row.days));
  const [period, setPeriod] = useState<TrackingPeriod>(() => trackingPeriods.find(n => n >= longest) ?? 30);
  const [printStart, setPrintStart] = useState("");
  const start = card.courseStart || printStart;
  const canTrack = !timed.length || isCourseDate(start);
  function print(mode: "labels" | "tracker") {
    flushSync(() => setPrintMode(mode));
    window.print();
  }
  const canShare = publicCardUrl(url);
  const shareLabel = t("Send on WhatsApp");
  const wa = whatsappUrl(
    patient,
    url,
    ui(patientLanguage)("Your Khurak medicine card"),
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage(t("Link copied."));
    } catch {
      linkField.current?.focus();
      linkField.current?.select();
      setMessage(t("The link is selected. Use your device’s Copy command."));
    }
  }
  return (
    <Workspace
      step={2}
      language={language}
      title={t("Your card is ready")}
      intro={t("Print one label for each package and share the reviewed card.")}
    >
      <div className="editor-grid">
        <div className="stack">
          <section className="panel">
            <div className="panel-title">
              <span className="tile">
                <Printer />
              </span>
              <h2>{patientCopy(language, "printHeading")}</h2>
            </div>
            <p>
              {t("Keep the original name, strength, batch and expiry visible.")}
            </p>
            <div className="share-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => print("labels")}
              >
                <Printer size={17} />
                {patientCopy(language, "labels")}
              </button>
            </div>
            <form onSubmit={(event) => {
              event.preventDefault();
              if(canTrack) print("tracker");
            }}>
              {timed.length > 0 && <div className="field-grid">
                <label>{patientCopy(language,"startDate")}
                  <input type="date" required value={start} readOnly={!!card.courseStart}
                    onChange={e=>setPrintStart(e.currentTarget.value)}
                    aria-describedby={card.courseStart ? undefined : "paper-start-help"}/>
                  {!card.courseStart && <small id="paper-start-help">{patientCopy(language,"printDateHint")}</small>}
                </label>
                <label>{patientCopy(language,"paperPeriod")}
                  <select value={period} onChange={e=>setPeriod(Number(e.currentTarget.value) as TrackingPeriod)}>
                    {trackingPeriods.map(n=><option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
              </div>}
              <button type="submit" className="secondary">
                <Printer size={17} />
                {patientCopy(language, "printPlan")}
              </button>
            </form>
            {printMode === "labels" || !canTrack ? (
              <div className="label-sheet" data-print-surface="labels">
                {card.medicines.map((m) => (
                  <div className="print-label" key={m.number}>
                    <Marker number={m.number} language={patientLanguage} />
                    <strong>
                      {m.name} {m.strength}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <MedicinePlanner
                card={card}
                reference={draftId.slice(0, 8).toUpperCase()}
                start={start}
                period={period}
              />
            )}
          </section>
          <PatientCard card={card} />
        </div>
        <aside className="panel share-box">
          <h2>{t("Share patient card")}</h2>
          <p>
            {t("Anyone with this link can open the card until")}{" "}
            {new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "Asia/Kolkata",
            }).format(card.expiresAt)}{" "}
            IST.
          </p>
          <label>
            {t("Card link")}
            <input
              ref={linkField}
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <div className="share-actions">
            <button className="secondary" onClick={copy}>
              <Copy size={16} />
              {t("Copy link")}
            </button>
            <a
              className="secondary"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={16} />
              {t("Open card")}
            </a>
          </div>
          <label>
            {t("Patient WhatsApp number (optional)")}
            <input
              type="tel"
              value={patient}
              placeholder="+91…"
              onChange={(e) => setPatient(e.target.value)}
            />
          </label>
          {wa ? (
            <a className="primary" href={wa} target="_blank" rel="noreferrer">
              <Send size={17} />
              {shareLabel}
            </a>
          ) : (
            <button className="primary" disabled>
              {shareLabel}
            </button>
          )}
          <small>
            {!canShare
              ? t(
                  "Local preview. A public HTTPS deployment is required to share this card across devices.",
                )
              : !wa
                ? t("Check the mobile number and country code.")
                : t(
                    "WhatsApp opens a prepared message. Press Send using the WhatsApp account already signed in.",
                  )}
          </small>
          <p role="status">{message}</p>
        </aside>
      </div>
    </Workspace>
  );
}
