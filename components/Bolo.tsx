"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AudioLines,
  SlidersHorizontal,
  Sparkles,
  ChevronDown,
  BookOpen,
  Globe2,
  Contact,
  FileText,
  X,
  Mic,
  Info,
} from "lucide-react";
import { Workspace } from "./Workspace";
import { DictateButton } from "./Speech";
import { useContacts } from "./ContactContext";
import { samples } from "@/lib/samples";
import { draftRequest } from "@/lib/client";
import { type Draft, type Mode } from "@/lib/domain";
import { languageOf, type Language } from "@/lib/language";
import { normalizePhone } from "@/lib/sharing";
import {
  languageLabels,
  modeName,
  preferenceKey,
  requestError,
  sampleName,
  translatedMessage,
  ui,
} from "@/lib/ui-copy";

export function Bolo({
  liveUnavailable,
  initial = null,
}: {
  liveUnavailable: string;
  initial?: Draft | null;
}) {
  const router = useRouter();
  const contacts = useContacts();
  const textField = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const resumeContacts = initial?.id === contacts.draftId;
  const [patient, setPatient] = useState(
    resumeContacts ? contacts.patient : "",
  );
  const [pharmacist, setPharmacist] = useState(
    resumeContacts ? contacts.pharmacist : "",
  );
  const [language, setLanguage] = useState<Language>(
    languageOf(initial?.interfaceLanguage ?? initial?.language),
  );
  const [patientOverride, setPatientOverride] = useState<Language | "">(
    initial?.language && initial.language !== initial.interfaceLanguage
      ? initial.language
      : "",
  );
  const [speechOverride, setSpeechOverride] = useState<Language | "">(
    initial?.speechLanguage &&
      initial.speechLanguage !== initial.interfaceLanguage
      ? initial.speechLanguage
      : "",
  );
  const [listening, setListening] = useState(false);
  const inFlight = useRef(false);
  const patientLanguage = patientOverride || language;
  const speechLanguage = speechOverride || language;
  const [text, setText] = useState(initial?.transcript || "");
  const currentText = useRef(initial?.transcript || "");
  const [mode, setMode] = useState<Mode>(initial?.extraction?.mode || "local");
  const [draft, setDraft] = useState<Draft | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = ui(language);

  useEffect(() => {
    if (!initial) {
      try {
        setLanguage(languageOf(localStorage.getItem(preferenceKey)));
        const patientPreference = localStorage.getItem(
          preferenceKey + ".patient",
        );
        const speechPreference = localStorage.getItem(
          preferenceKey + ".speech",
        );
        if (patientPreference)
          setPatientOverride(languageOf(patientPreference));
        if (speechPreference) setSpeechOverride(languageOf(speechPreference));
      } catch {
        /* Storage is optional. */
      }
    }
  }, [initial]);

  function selectLanguage(next: Language) {
    setLanguage(next);
    setError("");
    try {
      localStorage.setItem(preferenceKey, next);
    } catch {
      /* Selection still applies to this card. */
    }
  }

  function updateText(value: string) {
    currentText.current = value;
    setText(value);
    setError("");
    if (
      mode === "demo" &&
      !samples.some((sample) => sample.text === value.trim())
    )
      setMode("local");
  }

  function choose(index: number) {
    if (
      text.trim() &&
      text !== samples[index].text &&
      !window.confirm(t("Replace the current transcript with this example?"))
    )
      return;
    currentText.current = samples[index].text;
    setText(samples[index].text);
    setMode("demo");
    setError("");
    dialog.current?.close();
    textField.current?.focus();
  }

  async function create() {
    if (inFlight.current || listening) return;
    const transcript = textField.current?.value ?? currentText.current;
    if (!transcript.trim()) {
      setError(t("Speak, type or choose a fictional sample first."));
      textField.current?.focus();
      return;
    }
    const patientNumber = patient.trim() ? normalizePhone(patient) : "";
    const pharmacyNumber = pharmacist.trim() ? normalizePhone(pharmacist) : "";
    if (patientNumber === null || pharmacyNumber === null) {
      setError(
        t(
          "Enter a valid phone number with its country code, for example +91 followed by ten digits.",
        ),
      );
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      let d = draft;
      if (!d)
        d = await draftRequest("", "POST", {
          transcript,
          language: patientLanguage,
          interfaceLanguage: language,
          speechLanguage,
        });
      else if (
        d.transcript !== transcript ||
        languageOf(d.language) !== patientLanguage ||
        d.interfaceLanguage !== language ||
        d.speechLanguage !== speechLanguage ||
        d.state !== "DRAFT"
      )
        d = await draftRequest("/" + d.id, "PATCH", {
          revision: d.revision,
          transcript,
          language: patientLanguage,
          interfaceLanguage: language,
          speechLanguage,
        });
      setDraft(d);
      contacts.remember(d.id, patientNumber, pharmacyNumber);
      await draftRequest("/" + d.id + "/extract", "POST", {
        revision: d.revision,
        mode,
      });
      router.push("/check/" + d.id);
    } catch (e) {
      inFlight.current = false;
      setError(requestError(language, e));
      setBusy(false);
    }
  }

  return (
    <Workspace
      language={language}
      step={0}
      title={t("Create a medicine card")}
      intro={t(
        "Speak the instructions, check each package and share a guide your patient can read or hear.",
      )}
    >
      <div className="editor-grid">
        <section className="panel transcript-panel">
          <div className="panel-title">
            <span className="tile">
              <AudioLines />
            </span>
            <div>
              <h2>{t("Prescription transcript")}</h2>
              <p>{t("Dictate or type the fictional prescription.")}</p>
            </div>
          </div>
          <div className="input-top">
            <label htmlFor="transcript">{t("Medicine instructions")}</label>
            <button
              type="button"
              className="text-button"
              disabled={busy || listening}
              onClick={() => dialog.current?.showModal()}
            >
              <BookOpen size={16} />
              {t("Use a sample")}
            </button>
          </div>
          <div className="textarea-shell">
            <textarea
              id="transcript"
              ref={textField}
              value={text}
              maxLength={4000}
              disabled={busy}
              onChange={(e) => updateText(e.target.value)}
              placeholder={t(
                "Type or dictate a medicine name and its instructions…",
              )}
            />
            <div className="textarea-tools">
              <DictateButton
                language={language}
                speechLanguage={speechLanguage}
                onActiveChange={setListening}
                disabled={busy}
                onWords={(words) => {
                  if (busy) return;
                  const el = textField.current;
                  if (!el) return;
                  const previous = el.value;
                  const start = el.selectionStart,
                    end = el.selectionEnd;
                  const insert =
                    (start && !/\s/.test(previous[start - 1]) ? " " : "") +
                    words +
                    (end < previous.length ? " " : "");
                  el.setRangeText(insert, start, end, "end");
                  updateText(el.value.slice(0, 4000));
                }}
              />
              <small>{text.length} / 4,000</small>
            </div>
          </div>
          <div className="tip">
            <Mic size={19} />
            <div>
              <strong>Wispr Flow</strong> ·{" "}
              {t(
                "Focus the field, hold your Flow shortcut and speak. Release to insert your words. The browser mic uses a separate speech service.",
              )}
            </div>
          </div>
          <div className="form-bottom">
            <span className="quiet">
              <FileText size={15} />
              {t("Up to 6 medicines")}
            </span>
            <button
              type="button"
              className="primary"
              disabled={
                busy || listening || (mode === "gemini" && !!liveUnavailable)
              }
              onClick={create}
            >
              <Sparkles size={17} />
              {busy ? t("Preparing review…") : t("Build card")}
            </button>
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </section>
        <aside className="panel settings">
          <div className="panel-title">
            <span className="tile">
              <SlidersHorizontal />
            </span>
            <h2>{t("Card settings")}</h2>
          </div>
          <label htmlFor="locale">
            <Globe2 size={16} />
            {t("Interface language")}
          </label>
          <select
            id="locale"
            disabled={busy || listening}
            value={language}
            onChange={(e) => selectLanguage(languageOf(e.target.value))}
          >
            {Object.entries(languageLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <details className="contacts">
            <summary>{t("Patient and dictation languages")}</summary>
            {(
              [
                [
                  t("Patient card language"),
                  patientOverride,
                  setPatientOverride,
                  "patient",
                ],
                [
                  t("Dictation language"),
                  speechOverride,
                  setSpeechOverride,
                  "speech",
                ],
              ] as const
            ).map(([label, value, setValue, key]) => (
              <label key={label}>
                {label}
                <select
                  aria-label={label}
                  disabled={busy || listening}
                  value={value}
                  onChange={(e) => {
                    const next = e.target.value
                      ? languageOf(e.target.value)
                      : "";
                    setValue(next);
                    try {
                      localStorage.setItem(preferenceKey + "." + key, next);
                    } catch {
                      /* Private browsing can disable storage. */
                    }
                  }}
                >
                  <option value="">{t("Use interface language")}</option>
                  {Object.entries(languageLabels).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </details>
          <fieldset className="mode">
            <legend>{t("Extraction mode")}</legend>
            <div className="segmented">
              {(["local", "demo", "gemini"] as const).map((m) => (
                <button
                  disabled={busy}
                  type="button"
                  key={m}
                  aria-pressed={m === mode}
                  className={m === mode ? "selected" : ""}
                  onClick={() => {
                    setMode(m);
                    setError("");
                  }}
                >
                  {modeName(language, m)}
                </button>
              ))}
            </div>
            <small>
              {mode === "demo"
                ? t("Matches the listed fictional examples.")
                : mode === "local"
                  ? t(
                      "Use your own words without an API key. Check every detail against the source.",
                    )
                  : liveUnavailable
                    ? translatedMessage(language, liveUnavailable)
                    : t("Sends the fictional transcript to Gemini.")}
            </small>
          </fieldset>
          <details className="contacts">
            <summary>
              <Contact size={17} />
              {t("Optional contacts")}
              <ChevronDown size={15} />
            </summary>
            <label>
              {t("Patient WhatsApp")}
              <input
                type="tel"
                placeholder="+91…"
                value={patient}
                onChange={(e) => setPatient(e.target.value)}
              />
            </label>
            <label>
              {t("Pharmacist phone")}
              <input
                type="tel"
                placeholder="+91…"
                value={pharmacist}
                onChange={(e) => setPharmacist(e.target.value)}
              />
            </label>
          </details>
          <div className="settings-note">
            <Info size={15} />
            <span>{t("Drafts and shared cards each last seven days.")}</span>
          </div>
        </aside>
      </div>
      <dialog ref={dialog} className="dialog" aria-labelledby="samples-title">
        <div className="dialog-top">
          <BookOpen />
          <button
            autoFocus
            aria-label={t("Close samples")}
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2 id="samples-title">{t("Fictional samples")}</h2>
        <p>{t("Choose an example to put in the transcript field.")}</p>
        <div className="sample-list">
          {samples.map((s, i) => (
            <button key={s.title} onClick={() => choose(i)}>
              <strong>{sampleName(language, s.title)}</strong>
              <span>{s.text}</span>
            </button>
          ))}
        </div>
      </dialog>
    </Workspace>
  );
}
