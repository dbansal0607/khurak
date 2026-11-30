"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { DictationResults, type RecognitionResults } from "@/lib/dictation";
import { type Language } from "@/lib/language";
import { speechLabel, type SpeechLabel } from "@/lib/speech-copy";
import { voiceLocale } from "@/lib/voices";

type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((event: {results: RecognitionResults}) => void) | null;
  onerror: ((event: {error: string}) => void) | null;
  onend: (() => void) | null;
};

function recognitionEngine() {
  const browser = window as Window & {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return browser.isSecureContext ? browser.SpeechRecognition || browser.webkitSpeechRecognition : undefined;
}

type Props = {
  onWords: (final: string) => void;
  language?: Language;
  speechLanguage?: Language;
  onActiveChange?: (active: boolean) => void;
  disabled?: boolean;
};
export function DictateButton({onWords, language="hi", speechLanguage=language, onActiveChange, disabled=false}: Props) {
  const [phase, setPhase] = useState<"idle" | "listening" | "finishing">("idle");
  const [interim, setInterim] = useState("");
  const [problem, setProblem] = useState<SpeechLabel>();
  const active = useRef<Recognition | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const callbacks = useRef({onWords, onActiveChange});
  callbacks.current = {onWords, onActiveChange};
  const label = (key: SpeechLabel) => speechLabel(key, language);
  useEffect(() => {
    setPhase("idle");
    setInterim("");
    setProblem(undefined);
    return () => {
      clearTimeout(timer.current);
      const rec = active.current;
      if (!rec) return;
      active.current = null;
      rec.onresult = rec.onend = rec.onerror = null;
      try { rec.abort(); } catch { /* Recognition already ended. */ }
      callbacks.current.onActiveChange?.(false);
    };
  }, [speechLanguage,disabled]);

  function finish(rec: Recognition, error?: SpeechLabel) {
    if (rec !== active.current) return;
    clearTimeout(timer.current);
    active.current = null;
    rec.onresult = rec.onend = rec.onerror = null;
    setPhase("idle");
    setInterim("");
    setProblem(error);
    callbacks.current.onActiveChange?.(false);
  }
  function toggle() {
    if (disabled) return;
    const running = active.current;
    if (running) {
      setPhase("finishing");
      // stop() can still produce a final result before end. Never commit an interim on timeout.
      timer.current = setTimeout(() => {
        finish(running,"micFailed");
        try {running.abort();} catch { /* Ended between events. */ }
      }, 3500);
      try { running.stop(); } catch { finish(running,"micFailed"); }
      return;
    }
    const Ctor = recognitionEngine();
    if (!Ctor) {setProblem("noMic"); return;}
    let rec: Recognition;
    try { rec = new Ctor(); } catch { setProblem("micFailed"); return; }
    active.current = rec;
    const results = new DictationResults();
    let hasFinal = false;
    rec.lang = voiceLocale(speechLanguage);
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = ({results: latest}) => {
      if (active.current !== rec) return;
      const words = results.read(latest);
      setInterim(words.interim);
      if (words.final) {
        hasFinal = true;
        callbacks.current.onWords(words.final);
      }
    };
    rec.onerror = ({error}) => finish(rec,error === "not-allowed" || error === "service-not-allowed" ? "micDenied" : error === "no-speech" ? "noSpeech" : "micFailed");
    rec.onend = () => finish(rec,hasFinal ? undefined : "noSpeech");
    setProblem(undefined);
    setInterim("");
    setPhase("listening");
    callbacks.current.onActiveChange?.(true);
    try { rec.start(); } catch { finish(rec,"micFailed"); }
  }
  return <div className="voice-tool">
    <button type="button" className={"mic-button"+(phase!=="idle"?" recording":"")}
      onClick={toggle} disabled={disabled || phase==="finishing"} aria-pressed={phase!=="idle"}>
      {phase==="idle"?<Mic size={17}/>:<Square size={16}/>} {label(phase==="idle"?"mic":"stopMic")}
    </button>
    {(phase!=="idle" || problem) && <small role="status">{problem ? label(problem) : label(phase==="finishing"?"finishing":"listening")}</small>}
    {interim && <small>{label("interim")} · {interim}</small>}
  </div>;
}
