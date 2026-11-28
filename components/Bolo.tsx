"use client";
import { useRef, useState } from "react";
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
import { phonePattern, type Draft, type Mode } from "@/lib/domain";

export function Bolo({
  liveUnavailable,
  initial = null,
}: {
  liveUnavailable: string;
  initial?: Draft | null;
}) {
  const router = useRouter(),
    contacts = useContacts(),
    textField = useRef<HTMLTextAreaElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const resumeContacts = initial?.id === contacts.draftId;
  const [patient,setPatient]=useState(resumeContacts?contacts.patient:"");
  const [pharmacist,setPharmacist]=useState(resumeContacts?contacts.pharmacist:"");
  const [text, setText] = useState(initial?.transcript || ""),
    [mode, setMode] = useState<Mode>(initial?.extraction?.mode || "demo"),
    [draft, setDraft] = useState<Draft | null>(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  function choose(i: number) {
    if (
      text.trim() &&
      text !== samples[i].text &&
      !window.confirm(
        "Replace the current transcript with this fictional example?",
      )
    )
      return;
    setText(samples[i].text);
    setError("");
    dialog.current?.close();
    textField.current?.focus();
  }
  async function create() {
    if (!text.trim()) {
      setError("Speak, type or choose a fictional sample first.");
      textField.current?.focus();
      return;
    }
    if (
      [patient, pharmacist].some(
        (p) => p && !phonePattern.test(p),
      )
    ) {
      setError(
        "Enter phone numbers with a country code, for example +91 followed by 10 digits.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      let d = draft;
      if (!d) d = await draftRequest("", "POST", { transcript: text });
      else if (d.transcript !== text || d.state !== "DRAFT")
        d = await draftRequest("/" + d.id, "PATCH", {
          revision: d.revision,
          transcript: text,
        });
      setDraft(d);
      contacts.remember(d.id,patient,pharmacist);
      await draftRequest("/" + d.id + "/extract", "POST", {
        revision: d.revision,
        mode,
      });
      router.push("/check/" + d.id);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Workspace
      step={0}
      title="Create a medicine card"
      intro="Speak the instructions, check each package and share a guide your patient can read or hear."
    >
      <div className="editor-grid">
        <section className="panel transcript-panel">
          <div className="panel-title">
            <span className="tile">
              <AudioLines />
            </span>
            <div>
              <h2>Prescription transcript</h2>
              <p>Dictate or type the instructions in Hinglish.</p>
            </div>
          </div>
          <div className="input-top">
            <label htmlFor="transcript">Medicine instructions</label>
            <button
              className="text-button"
              onClick={() => dialog.current?.showModal()}
            >
              <BookOpen size={16} /> Use a sample
            </button>
          </div>
          <div className="textarea-shell">
            <textarea
              id="transcript"
              ref={textField}
              value={text}
              disabled={busy}
              onChange={(e) => {
                setText(e.target.value);
                setError("");
              }}
              maxLength={4000}
              placeholder="Thyronorm subah khaali pet, Telma raat ko…"
            />
            <div className="textarea-tools">
              <DictateButton
                onWords={(words) => {
                  const el = textField.current;
                  const start = el?.selectionStart ?? text.length,
                    end = el?.selectionEnd ?? start;
                  const insert =
                    (start && !/\s/.test(text[start - 1]) ? " " : "") +
                    words +
                    (end < text.length ? " " : "");
                  setText(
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
              <small>{text.length.toLocaleString()} / 4,000</small>
            </div>
          </div>
          <div className="tip">
            <Mic size={19} />
            <div>
              <strong>Using Wispr Flow?</strong> Focus the field, hold your Flow
              shortcut and speak. Release to insert your words. The browser mic
              uses your browser’s speech service.
            </div>
          </div>
          <div className="form-bottom">
            <span className="quiet">
              <FileText size={15} /> Up to 6 medicines
            </span>
            <button
              type="button"
              className="primary"
              disabled={busy || (mode === "gemini" && !!liveUnavailable)}
              onClick={create}
            >
              <Sparkles size={17} />
              {busy ? "Preparing review…" : "Banao · Build card"}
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
            <h2>Card settings</h2>
          </div>
          <label htmlFor="locale">
            <Globe2 size={16} /> Patient language
          </label>
          <select id="locale" defaultValue="hi">
            <option value="hi">हिन्दी · Hindi</option>
            <option disabled>मराठी · Pending review</option>
            <option disabled>தமிழ் · Pending review</option>
            <option disabled>বাংলা · Pending review</option>
          </select>
          <fieldset className="mode">
            <legend>Extraction mode</legend>
            <div className="segmented">
              {(["demo", "gemini"] as const).map((m) => (
                <button
                  type="button"
                  key={m}
                  aria-pressed={m === mode}
                  className={m === mode ? "selected" : ""}
                  onClick={() => setMode(m)}
                >
                  {m === "demo" ? "Demo Mode" : "Live Gemini"}
                </button>
              ))}
            </div>
            <small>
              {mode === "demo"
                ? "Uses the listed fictional examples."
                : liveUnavailable ||
                  "Uses the server’s configured Gemini model."}
            </small>
          </fieldset>
          <details className="contacts">
            <summary>
              <Contact size={17} /> Optional contacts <ChevronDown size={15} />
            </summary>
            <label>
              Patient WhatsApp
              <input
                type="tel"
                placeholder="+91…"
                value={patient}
                onChange={(e) => setPatient(e.target.value)}
              />
            </label>
            <label>
              Pharmacist phone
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
            <span>Drafts and shared cards each last seven days.</span>
          </div>
        </aside>
      </div>
      <dialog className="dialog" ref={dialog}>
        <div className="dialog-top">
          <BookOpen />
          <button
            autoFocus
            aria-label="Close samples"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2>Fictional samples</h2>
        <p>Choose the transcript to place in BOLO.</p>
        <div className="sample-list">
          {samples.map((s, i) => (
            <button key={s.title} onClick={() => choose(i)}>
              <strong>{s.title}</strong>
              <span>{s.text}</span>
            </button>
          ))}
        </div>
      </dialog>
    </Workspace>
  );
}
