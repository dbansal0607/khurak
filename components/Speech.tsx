"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { pick, type Language } from "@/lib/language";
import { selectVoice, voiceLocale } from "@/lib/voices";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult:
    | ((e: {
        resultIndex: number;
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
function engine() {
  const w = window as Window & {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return window.isSecureContext
    ? w.SpeechRecognition || w.webkitSpeechRecognition
    : undefined;
}
export function DictateButton({ onWords, language = "hi" }: { onWords: (s: string) => void; language?: Language }) {
  const t = (en: string, hi: string, hinglish: string) => pick(language, en, hi, hinglish);
  const [listening, setListening] = useState(false),
    [status, setStatus] = useState("");
  const active = useRef<Recognition | null>(null),
    callback = useRef(onWords);
  callback.current = onWords;
  useEffect(() => {
    setListening(false);
    setStatus("");
    return () => {
      if (active.current) {
        active.current.onend = null;
        active.current.onresult = null;
        active.current.onerror = null;
        active.current.abort();
        active.current = null;
      }
    };
  }, [language]);
  function toggle() {
    if (active.current) {
      active.current.stop();
      return;
    }
    const Ctor = engine();
    if (!Ctor) {
      setStatus(
        t("Browser mic unavailable. Use Wispr Flow, keyboard dictation or type.", "ब्राउज़र माइक उपलब्ध नहीं है। Wispr Flow, कीबोर्ड माइक या टाइपिंग का उपयोग करें।", "Browser mic nahi mil raha. Wispr Flow, keyboard mic ya typing istemaal karein."),
      );
      return;
    }
    const rec = new Ctor();
    active.current = rec;
    rec.lang = voiceLocale(language);
    rec.interimResults = false;
    rec.continuous = false;
    let nextIndex = 0;
    rec.onresult = (e) => {
      for (
        let i = Math.max(nextIndex, e.resultIndex);
        i < e.results.length;
        i++
      ) {
        if (e.results[i].isFinal) {
          callback.current(e.results[i][0].transcript.trim());
          nextIndex = i + 1;
        }
      }
    };
    rec.onerror = (e) => {
      setStatus(
        e.error === "not-allowed"
          ? t("Microphone permission denied. Allow it in browser settings or type.", "माइक की अनुमति नहीं मिली। ब्राउज़र सेटिंग्स में अनुमति दें या टाइप करें।", "Mic ki permission nahi mili. Browser settings mein allow karein ya type karein.")
          : t("Speech input unavailable. Your text is preserved.", "माइक उपलब्ध नहीं है। आपका लिखा हुआ पाठ सुरक्षित है।", "Voice input nahi mil raha. Aapka likha hua text surakshit hai."),
      );
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      active.current = null;
    };
    try {
      rec.start();
      setListening(true);
      setStatus("");
    } catch {
      active.current = null;
      setStatus(t("Could not start the microphone. Try again or type.", "माइक शुरू नहीं हुआ। फिर कोशिश करें या टाइप करें।", "Mic shuru nahi hua. Dobara koshish karein ya type karein."));
    }
  }
  return (
    <div className="voice-tool">
      <button
        className={"mic-button" + (listening ? " recording" : "")}
        type="button"
        onClick={toggle}
        aria-pressed={listening}
      >
        {listening ? <Square size={16} /> : <Mic size={17} />}{" "}
        {listening ? t("Stop listening", "माइक बंद करें", "Mic band karein") : t("Browser mic", "ब्राउज़र माइक", "Browser mic")}
      </button>
      {status && <small role="status">{status}</small>}
    </div>
  );
}
type CloudDose = { token: string; number: number; occurrence: number };
export function Listen({
  lines,
  label,
  cloud,
  language = "hi",
}: {
  lines: string[];
  label?: string;
  cloud?: CloudDose;
  language?: Language;
}) {
  const t = (en: string, hi: string, hinglish: string) => pick(language, en, hi, hinglish);
  const [phase, setPhase] = useState<"idle" | "loading" | "playing">("idle"),
    [error, setError] = useState("");
  const run = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    utter = useRef<SpeechSynthesisUtterance | null>(null);
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  useEffect(() => {
    window.speechSynthesis?.getVoices();
    setPhase("idle");
    setError("");
    const stop = () => {
      run.current++;
      clear();
      utter.current = null;
      setPhase("idle");
    };
    window.addEventListener("khurak-stop", stop);
    return () => {
      window.removeEventListener("khurak-stop", stop);
      run.current++;
      clear();
      if (utter.current) window.speechSynthesis?.cancel();
    };
  }, [language]);
  function toggle() {
    const synth = window.speechSynthesis;
    window.dispatchEvent(new Event("khurak-stop"));
    synth?.cancel();
    setError("");
    if (phase !== "idle") return;
    if (!synth) {
      setError(t("Audio is unavailable. Read the instructions below.", "आवाज़ उपलब्ध नहीं है। निर्देश नीचे पढ़ें।", "Awaaz nahi mil rahi. Neeche nirdesh padhein."));
      return;
    }
    const id = ++run.current;
    setPhase("loading");
    const start = () => {
      if (run.current !== id) return;
      const voice = selectVoice(synth.getVoices(), language);
      if (!voice) {
        setPhase("idle");
        setError(
          t("An English voice is unavailable. Read the directions or install an English voice.", "हिंदी आवाज़ उपलब्ध नहीं है। निर्देश पढ़ें या हिंदी वॉइस स्थापित करें।", "Hindi voice nahi mili. Nirdesh padhein ya device mein Hindi voice install karein."),
        );
        return;
      }
      const play = (index: number) => {
        if (run.current !== id) return;
        if (index >= lines.length) {
          setPhase("idle");
          utter.current = null;
          return;
        }
        const u = new SpeechSynthesisUtterance(lines[index]);
        utter.current = u;
        u.lang = voice.lang;
        u.voice = voice;
        u.rate = 0.9;
        timer.current = setTimeout(() => {
          if (run.current === id) {
            run.current++;
            synth.cancel();
            setPhase("idle");
            setError(t("Audio did not start. Try again.", "आवाज़ शुरू नहीं हुई। दोबारा कोशिश करें।", "Awaaz shuru nahi hui. Dobara koshish karein."));
          }
        }, 5000);
        u.onstart = () => {
          if (run.current === id) {
            clear();
            setPhase("playing");
          }
        };
        u.onend = () => {
          if (run.current === id) {
            clear();
            play(index + 1);
          }
        };
        u.onerror = () => {
          if (run.current === id) {
            clear();
            setPhase("idle");
            setError(t("Audio is unavailable. Read the instructions.", "आवाज़ उपलब्ध नहीं है। निर्देश पढ़ें।", "Awaaz nahi mil rahi. Nirdesh padhein."));
          }
        };
        synth.speak(u);
      };
      play(0);
    };
    if (synth.getVoices().length) start();
    else {
      const ready = () => {
        synth.removeEventListener("voiceschanged", ready);
        if (run.current === id) {
          clear();
          start();
        }
      };
      synth.addEventListener("voiceschanged", ready, { once: true });
      timer.current = setTimeout(ready, 900);
    }
  }
  return (
    <span className="listen-wrap">
      <button type="button" className="listen" onClick={toggle}>
        {phase === "idle" ? <Volume2 size={20} /> : <Square size={18} />}{" "}
        {phase === "idle" ? label ?? t("Listen", "सुनिए", "Suniye") : phase === "loading" ? t("Cancel", "रद्द करें", "Radd karein") : t("Stop", "रोकें", "Rokein")}
      </button>
      {error && (
        <>
          <small role="status">{error}</small>
          {cloud && <CloudListen dose={cloud} language={language} />}
        </>
      )}
    </span>
  );
}
function CloudListen({ dose, language }: { dose: CloudDose; language: Language }) {
  const t = (en: string, hi: string, hinglish: string) => pick(language, en, hi, hinglish);
  const audio = useRef<HTMLAudioElement | null>(null),
    request = useRef<AbortController | null>(null);
  const [active, setActive] = useState(false),
    [failed, setFailed] = useState(false);
  function release() {
    request.current?.abort();
    request.current = null;
    if (audio.current) {
      audio.current.onended = null;
      audio.current.onerror = null;
      audio.current.pause();
      URL.revokeObjectURL(audio.current.src);
      audio.current = null;
    }
  }
  useEffect(() => {
    const stop = () => {
      release();
      setActive(false);
    };
    window.addEventListener("khurak-stop", stop);
    return () => {
      window.removeEventListener("khurak-stop", stop);
      release();
    };
  }, []);
  async function play() {
    window.dispatchEvent(new Event("khurak-stop"));
    window.speechSynthesis?.cancel();
    if (active) return;
    const controller = new AbortController();
    request.current = controller;
    setActive(true);
    setFailed(false);
    try {
      const r = await fetch("/api/card-audio", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(dose),
        signal: controller.signal,
      });
      if (!r.ok) throw new Error("Unavailable");
      const blob = await r.blob();
      if (controller.signal.aborted) return;
      const a = new Audio(URL.createObjectURL(blob));
      audio.current = a;
      a.onended = () => {
        release();
        setActive(false);
      };
      a.onerror = () => {
        release();
        setActive(false);
        setFailed(true);
      };
      await a.play();
    } catch {
      if (!controller.signal.aborted) {
        release();
        setActive(false);
        setFailed(true);
      }
    }
  }
  return (
    <>
      <button type="button" className="secondary" onClick={play}>
        {active ? t("Stop", "रोकें", "Rokein") : t("Listen with Sarvam", "सर्वम से सुनिए", "Sarvam se suniye")}
      </button>
      {failed && <small role="status">{t("Sarvam audio is unavailable.", "सर्वम की आवाज़ उपलब्ध नहीं है।", "Sarvam ki awaaz nahi mil rahi.")}</small>}
    </>
  );
}
