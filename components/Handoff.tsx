"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Printer, Copy, Send, ExternalLink, Save } from "lucide-react";
import { localizeCard, type Card, type Draft } from "@/lib/domain";
import { languageOf, languages, type Language } from "@/lib/language";
import { draftRequest } from "@/lib/client";
import { languageLabels, requestError, translatedMessage, ui } from "@/lib/ui-copy";
import { normalizePhone, publicCardUrl, whatsappUrl } from "@/lib/sharing";
import { localDate } from "@/lib/tracking";
import { Workspace } from "./Workspace";
import { Marker, PatientCard } from "./PatientCard";
import { MedicinePlanner } from "./MedicinePlanner";
import {
  isCourseDate,
  trackerRows,
  trackingPeriods,
  type TrackingPeriod,
} from "@/lib/course-calendar";
import { patientCopy } from "./patient-copy";
import { useContacts } from "./ContactContext";

export function Handoff({
  card,
  url,
  draftId,
  interfaceLanguage,
  initialRevision,
  initialSharePhone = false,
}: {
  card: Card;
  url: string;
  draftId: string;
  interfaceLanguage?: Language;
  initialRevision?: number;
  initialSharePhone?: boolean;
}) {
  const contacts = useContacts();
  const patientLanguage = languageOf(card.locale);
  const language = interfaceLanguage ?? patientLanguage;
  const t = ui(language);
  const [liveCard, setLiveCard] = useState<Card>(card);
  const revisionRef = useRef(initialRevision ?? 1);
  const [printLanguage, setPrintLanguage] = useState<Language>(patientLanguage);
  const initialContacts = contacts.forDraft(draftId);
  const [patient, setPatient] = useState(initialContacts.patient);
  const [pharmacistPhone, setPharmacistPhone] = useState(
    card.pharmacistPhone || initialContacts.pharmacist || "",
  );
  const [sharePhone, setSharePhone] = useState(
    initialSharePhone || Boolean(card.pharmacistPhone),
  );
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const linkField = useRef<HTMLInputElement>(null);
  const [printMode, setPrintMode] = useState<"labels" | "tracker">("labels");
  const { timed } = trackerRows(card.medicines);
  const longest = Math.max(0, ...timed.map((row) => row.days));
  const [period, setPeriod] = useState<TrackingPeriod>(
    () => trackingPeriods.find((n) => n >= longest) ?? 30,
  );
  const [printStart, setPrintStart] = useState(card.courseStart || "");

  useEffect(() => {
    const saved = contacts.forDraft(draftId);
    if (saved.patient && !patient) setPatient(saved.patient);
  }, [contacts, draftId, patient]);

  const start = printStart;
  const normalizedPharmacist = sharePhone
    ? normalizePhone(pharmacistPhone) || ""
    : "";
  const previewCard = localizeCard(
    {
      ...liveCard,
      ...(isCourseDate(start) ? { courseStart: start } : { courseStart: undefined }),
      pharmacistPhone: normalizedPharmacist,
    },
    printLanguage,
  );
  const canTrack = !timed.length || isCourseDate(start);

  async function saveHandoff(explicit: boolean) {
    const courseStart = start && isCourseDate(start) ? start : "";
    if (sharePhone && !normalizePhone(pharmacistPhone)) {
      if (explicit) {
        setMessage(
          translatedMessage(
            language,
            "Enter a valid international pharmacist phone number.",
          ),
        );
      }
      return;
    }
    if (explicit) {
      setSaving(true);
      setMessage("");
    }
    try {
      const updated = (await draftRequest("/" + draftId + "/handoff", "POST", {
        revision: revisionRef.current,
        ...(courseStart ? { courseStart } : { courseStart: "" }),
        pharmacistPhone,
        sharePhone,
      })) as unknown as { draft: Draft; card: Card };
      revisionRef.current = updated.draft.revision;
      setLiveCard(updated.card);
      contacts.remember(draftId, patient, pharmacistPhone);
      if (explicit) {
        setMessage(
          t("Course date and pharmacist contact updated on the patient card."),
        );
      }
    } catch (err) {
      if (explicit) setMessage(requestError(language, err));
    } finally {
      if (explicit) setSaving(false);
    }
  }

  function print(mode: "labels" | "tracker") {
    flushSync(() => setPrintMode(mode));
    window.print();
    if (mode === "tracker") {
      const changed =
        (isCourseDate(start) ? start : undefined) !== liveCard.courseStart ||
        normalizedPharmacist !== liveCard.pharmacistPhone;
      if (changed) void saveHandoff(false);
    }
  }

  const canShare = publicCardUrl(url);
  const validPatient = Boolean(patient.trim() && normalizePhone(patient));
  const shareLabel = t("Send on WhatsApp");
  const wa = validPatient
    ? whatsappUrl(patient, url, ui(patientLanguage)("Your Khurak medicine card"))
    : null;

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
            <div className="field-grid">
              <label>
                {patientCopy(language, "trackerLanguage")}
                <select
                  value={printLanguage}
                  onChange={(e) => setPrintLanguage(languageOf(e.target.value))}
                >
                  {languages.map((code) => (
                    <option key={code} value={code}>
                      {languageLabels[code]}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <div
                  className="segmented"
                  role="group"
                  aria-label={patientCopy(language, "printHeading")}
                >
                  <button
                    type="button"
                    aria-pressed={printMode === "labels"}
                    className={printMode === "labels" ? "selected" : ""}
                    onClick={() => setPrintMode("labels")}
                  >
                    {patientCopy(language, "previewLabels")}
                  </button>
                  <button
                    type="button"
                    aria-pressed={printMode === "tracker"}
                    className={printMode === "tracker" ? "selected" : ""}
                    onClick={() => {
                      if (!start && timed.length)
                        setPrintStart(localDate(new Date()));
                      setPrintMode("tracker");
                    }}
                  >
                    {patientCopy(language, "previewTracker")}
                  </button>
                </div>
              </div>
            </div>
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
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (canTrack) print("tracker");
              }}
            >
              <div className="field-grid">
                <label>
                  {patientCopy(language, "startDate")}
                  <input
                    type="date"
                    required={timed.length > 0}
                    value={start}
                    onChange={(e) => {
                      setPrintStart(e.currentTarget.value);
                      setMessage("");
                    }}
                    aria-describedby="paper-start-help"
                  />
                  <small id="paper-start-help">
                    {patientCopy(language, "printDateHint")}
                  </small>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setPrintStart(localDate(new Date()))}
                  >
                    {patientCopy(language, "today")}
                  </button>
                </label>
                {timed.length > 0 && (
                  <label>
                    {patientCopy(language, "paperPeriod")}
                    <select
                      value={period}
                      onChange={(e) =>
                        setPeriod(
                          Number(e.currentTarget.value) as TrackingPeriod,
                        )
                      }
                    >
                      {trackingPeriods.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <button type="submit" className="secondary">
                <Printer size={17} />
                {patientCopy(language, "printPlan")}
              </button>
            </form>
            {printMode === "labels" || !canTrack ? (
              <div className="label-sheet" data-print-surface="labels">
                {previewCard.medicines.map((m) => (
                  <div className="print-label" key={m.number}>
                    <Marker number={m.number} language={printLanguage} />
                    <strong>
                      {m.name} {m.strength}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <MedicinePlanner
                card={previewCard}
                reference={draftId.slice(0, 8).toUpperCase()}
                start={start}
                period={period}
              />
            )}
          </section>
          <PatientCard card={previewCard} />
        </div>
        <aside className="panel share-box">
          <h2>{t("Share patient card")}</h2>
          <p>
            {t("Anyone with this link can open the card until")}{" "}
            {new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "Asia/Kolkata",
            }).format(liveCard.expiresAt)}{" "}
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
            <button type="button" className="secondary" onClick={copy}>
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
            {t("Patient phone number")} <span aria-hidden="true">*</span>
            <input
              type="tel"
              required
              value={patient}
              placeholder="+91 98765 43210"
              onChange={(e) => {
                const next = e.target.value;
                setPatient(next);
                contacts.remember(draftId, next, pharmacistPhone);
              }}
            />
          </label>
          {wa ? (
            <a className="primary" href={wa} target="_blank" rel="noreferrer">
              <Send size={17} />
              {shareLabel}
            </a>
          ) : (
            <button type="button" className="primary" disabled>
              <Send size={17} />
              {shareLabel}
            </button>
          )}
          <small>
            {!canShare
              ? t(
                  "Local preview. A public HTTPS deployment is required to share this card across devices.",
                )
              : !validPatient
                ? t("Enter a valid patient mobile number to share.")
                : t(
                    "WhatsApp opens a prepared message. Press Send using the WhatsApp account already signed in.",
                  )}
          </small>

          <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "14px 0" }} />

          <section id="phone" aria-label={t("Pharmacist contact")}>
            <h3>{t("Pharmacist contact")}</h3>
            <label>
              {t("Callback number")}
              <input
                type="tel"
                value={pharmacistPhone}
                placeholder="+91…"
                onChange={(e) => {
                  const next = e.target.value;
                  setPharmacistPhone(next);
                  contacts.remember(draftId, patient, next);
                  setMessage("");
                }}
              />
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                checked={sharePhone}
                onChange={(e) => {
                  setSharePhone(e.target.checked);
                  setMessage("");
                }}
              />
              {t("Show this number on the patient card.")}
            </label>
            <button
              type="button"
              className="secondary"
              disabled={saving}
              onClick={() => void saveHandoff(true)}
            >
              <Save size={16} />
              {saving ? t("Saving…") : t("Save course & contact")}
            </button>
          </section>

          <p role="status">{message}</p>
        </aside>
      </div>
    </Workspace>
  );
}
