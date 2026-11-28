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
    languageOf(initial?.language),
  );
  const [text, setText] = useState(initial?.transcript || "");
  const [mode, setMode] = useState<Mode>(initial?.extraction?.mode || "local");
  const [draft, setDraft] = useState<Draft | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = ui(language);

  useEffect(() => {
    if (!initial) {
      try {
        setLanguage(languageOf(localStorage.getItem(preferenceKey)));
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
    setText(value);
    setError("");
    if (mode !== "gemini")
      setMode(
        samples.some((sample) => sample.text === value.trim())
          ? "demo"
          : "local",
      );
  }

  function choose(index: number) {
    if (
      text.trim() &&
      text !== samples[index].text &&
      !window.confirm(
        t(
          "Replace the current transcript with this example?",
          "मौजूदा निर्देशों की जगह यह उदाहरण रखें?",
          "Maujooda nirdesh ki jagah yeh example rakhein?",
        ),
      )
    )
      return;
    setText(samples[index].text);
    setMode("demo");
    setError("");
    dialog.current?.close();
    textField.current?.focus();
  }

  async function create() {
    if (!text.trim()) {
      setError(
        t(
          "Speak, type or choose a fictional sample first.",
          "पहले निर्देश बोलें, लिखें या कोई काल्पनिक उदाहरण चुनें।",
          "Pehle nirdesh bolein, likhein ya koi kalpanik example chunein.",
        ),
      );
      textField.current?.focus();
      return;
    }
    const patientNumber = patient.trim() ? normalizePhone(patient) : "";
    const pharmacyNumber = pharmacist.trim() ? normalizePhone(pharmacist) : "";
    if (patientNumber === null || pharmacyNumber === null) {
      setError(
        t(
          "Enter a valid phone number with its country code, for example +91 followed by ten digits.",
          "देश कोड सहित सही फ़ोन नंबर लिखें, जैसे +91 के बाद दस अंक।",
          "Country code ke saath sahi phone number likhein, jaise +91 ke baad das ank.",
        ),
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      let d = draft;
      if (!d)
        d = await draftRequest("", "POST", { transcript: text, language });
      else if (
        d.transcript !== text ||
        languageOf(d.language) !== language ||
        d.state !== "DRAFT"
      )
        d = await draftRequest("/" + d.id, "PATCH", {
          revision: d.revision,
          transcript: text,
          language,
        });
      setDraft(d);
      contacts.remember(d.id, patientNumber, pharmacyNumber);
      await draftRequest("/" + d.id + "/extract", "POST", {
        revision: d.revision,
        mode,
      });
      router.push("/check/" + d.id);
    } catch (e) {
      setError(requestError(language, e));
      setBusy(false);
    }
  }

  return (
    <Workspace
      language={language}
      step={0}
      title={t(
        "Create a medicine card",
        "दवा का कार्ड बनाएँ",
        "Dawai ka card banaayein",
      )}
      intro={t(
        "Speak the instructions, check each package and share a guide your patient can read or hear.",
        "निर्देश बोलें, हर पैक जाँचें और मरीज़ को पढ़ने या सुनने के लिए कार्ड भेजें।",
        "Nirdesh bolein, har pack jaanchein aur patient ko padhne ya sunne ke liye card bhejein.",
      )}
    >
      <div className="editor-grid">
        <section className="panel transcript-panel">
          <div className="panel-title">
            <span className="tile">
              <AudioLines />
            </span>
            <div>
              <h2>
                {t(
                  "Prescription transcript",
                  "पर्चे के निर्देश",
                  "Parchi ke nirdesh",
                )}
              </h2>
              <p>
                {t(
                  "Dictate or type the fictional prescription.",
                  "काल्पनिक पर्चे के निर्देश बोलें या लिखें।",
                  "Kalpanik parchi ke nirdesh bolein ya likhein.",
                )}
              </p>
            </div>
          </div>
          <div className="input-top">
            <label htmlFor="transcript">
              {t("Medicine instructions", "दवा के निर्देश", "Dawai ke nirdesh")}
            </label>
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={() => dialog.current?.showModal()}
            >
              <BookOpen size={16} />
              {t("Use a sample", "उदाहरण चुनें", "Example chunein")}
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
                "दवा का नाम और उसके निर्देश बोलें या लिखें…",
                "Dawai ka naam aur uske nirdesh bolein ya likhein…",
              )}
            />
            <div className="textarea-tools">
              <DictateButton
                language={language}
                onWords={(words) => {
                  if (busy) return;
                  const el = textField.current;
                  const start = el?.selectionStart ?? text.length,
                    end = el?.selectionEnd ?? start;
                  const insert =
                    (start && !/\s/.test(text[start - 1]) ? " " : "") +
                    words +
                    (end < text.length ? " " : "");
                  updateText(
                    (text.slice(0, start) + insert + text.slice(end)).slice(
                      0,
                      4000,
                    ),
                  );
                  requestAnimationFrame(() => {
                    el?.focus();
                    el?.setSelectionRange(
                      start + insert.length,
                      start + insert.length,
                    );
                  });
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
                "निर्देशों वाले बॉक्स में क्लिक करें। Flow का शॉर्टकट दबाकर बोलें और लिखने के लिए छोड़ें। ब्राउज़र माइक अलग सेवा का उपयोग करता है।",
                "Field par click karein. Flow ka shortcut dabaakar bolein aur likhne ke liye chhodein. Browser mic apni speech service use karta hai.",
              )}
            </div>
          </div>
          <div className="form-bottom">
            <span className="quiet">
              <FileText size={15} />
              {t("Up to 6 medicines", "अधिकतम 6 दवाएँ", "Adhiktam 6 dawaiyaan")}
            </span>
            <button
              type="button"
              className="primary"
              disabled={busy || (mode === "gemini" && !!liveUnavailable)}
              onClick={create}
            >
              <Sparkles size={17} />
              {busy
                ? t(
                    "Preparing review…",
                    "जाँच तैयार हो रही है…",
                    "Review taiyaar ho raha hai…",
                  )
                : t("Build card", "कार्ड बनाएँ", "Card banaayein")}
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
            <h2>{t("Card settings", "कार्ड की सेटिंग", "Card ki settings")}</h2>
          </div>
          <label htmlFor="locale">
            <Globe2 size={16} />
            {t(
              "App and card language",
              "ऐप और कार्ड की भाषा",
              "App aur card ki bhasha",
            )}
          </label>
          <select
            id="locale"
            disabled={busy}
            value={language}
            onChange={(e) => selectLanguage(languageOf(e.target.value))}
          >
            {Object.entries(languageLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <fieldset className="mode">
            <legend>
              {t(
                "Extraction mode",
                "निर्देश समझने का तरीका",
                "Nirdesh samajhne ka tareeka",
              )}
            </legend>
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
                ? t(
                    "Matches the listed fictional examples.",
                    "सूची में दिए काल्पनिक उदाहरणों को पहचानता है।",
                    "List mein diye kalpanik examples ko pehchaanta hai.",
                  )
                : mode === "local"
                  ? t(
                      "Use your own words without an API key. Check every detail against the source.",
                      "बिना API कुंजी अपने शब्दों में निर्देश लिखें। हर विवरण पर्चे से मिलाएँ।",
                      "Bina API key apne shabdon mein nirdesh likhein. Har detail parchi se milaayein.",
                    )
                  : liveUnavailable
                    ? translatedMessage(language, liveUnavailable)
                    : t(
                        "Sends the fictional transcript to Gemini.",
                        "काल्पनिक निर्देश Gemini को भेजता है।",
                        "Kalpanik nirdesh Gemini ko bhejta hai.",
                      )}
            </small>
          </fieldset>
          <details className="contacts">
            <summary>
              <Contact size={17} />
              {t("Optional contacts", "वैकल्पिक संपर्क", "Vaikalpik contacts")}
              <ChevronDown size={15} />
            </summary>
            <label>
              {t(
                "Patient WhatsApp",
                "मरीज़ का WhatsApp",
                "Patient ka WhatsApp",
              )}
              <input
                type="tel"
                placeholder="+91…"
                value={patient}
                onChange={(e) => setPatient(e.target.value)}
              />
            </label>
            <label>
              {t(
                "Pharmacist phone",
                "फ़ार्मासिस्ट का फ़ोन",
                "Pharmacist ka phone",
              )}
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
            <span>
              {t(
                "Drafts and shared cards each last seven days.",
                "ड्राफ़्ट और साझा कार्ड दोनों की अवधि सात दिन है।",
                "Draft aur shared card dono ki avadhi saat din hai.",
              )}
            </span>
          </div>
        </aside>
      </div>
      <dialog ref={dialog} className="dialog" aria-labelledby="samples-title">
        <div className="dialog-top">
          <BookOpen />
          <button
            autoFocus
            aria-label={t(
              "Close samples",
              "उदाहरण बंद करें",
              "Examples band karein",
            )}
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2 id="samples-title">
          {t("Fictional samples", "काल्पनिक उदाहरण", "Kalpanik examples")}
        </h2>
        <p>
          {t(
            "Choose an example to put in the transcript field.",
            "निर्देशों वाले बॉक्स में रखने के लिए उदाहरण चुनें।",
            "Nirdeshon ke box mein rakhne ke liye example chunein.",
          )}
        </p>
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
