import type { Language } from "./language";
import { selectVoice } from "./voices";
import type { SpeechLabel } from "./speech-copy";

export type AudioState =
  | { phase: "idle" | "loading" }
  | { phase: "playing" | "paused"; canPause: boolean }
  | { phase: "error"; problem: SpeechLabel };
type Session = {
  owner: symbol;
  update: (state: AudioState) => void;
  cleanup: () => void;
  pause?: () => void;
  resume?: () => void;
};
export type CloudDose = { token: string; number: number; occurrence: number };

/** Use natural breaks in long instructions without splitting package spellings, times or fractions. */
export function speechChunks(lines: readonly string[], limit = 220): string[] {
  const chunks: string[] = [];
  for (const source of lines) {
    const line = source.trim();
    if (!line) continue;
    if (line.length <= limit) { chunks.push(line); continue; }
    let current = "";
    for (const word of line.split(/\s+/u)) {
      if (current && (current.length + word.length + 1 > limit ||
        (current.length >= limit / 2 && /[.!?।]$/u.test(current)))) {
        chunks.push(current);
        current = "";
      }
      current += (current ? " " : "") + word;
    }
    if (current) chunks.push(current);
  }
  return chunks;
}

type SpeechPlatform = {
  synth?: SpeechSynthesis;
  makeUtterance: (text: string) => SpeechSynthesisUtterance;
};
export class NarrationController {
  private active: Session | undefined;
  private readonly onPageHide = () => this.stop();
  constructor(private platform: () => SpeechPlatform = () => ({
    synth: window.speechSynthesis,
    makeUtterance: text => new SpeechSynthesisUtterance(text),
  })) {}

  stop(owner?: symbol, notify = true) {
    const session = this.active;
    if (!session || (owner && owner !== session.owner)) return;
    this.active = undefined;
    if (typeof window !== "undefined") window.removeEventListener("pagehide", this.onPageHide);
    session.cleanup();
    if (notify) session.update({phase:"idle"});
  }
  pause(owner: symbol) {
    if (this.active?.owner === owner) this.active.pause?.();
  }
  resume(owner: symbol) {
    if (this.active?.owner === owner) this.active.resume?.();
  }
  private begin(owner: symbol, update: Session["update"]): Session {
    this.stop();
    const session = { owner, update, cleanup: () => {} };
    this.active = session;
    if (typeof window !== "undefined") window.addEventListener("pagehide", this.onPageHide);
    update({phase:"loading"});
    return session;
  }
  private finish(session: Session, problem?: SpeechLabel) {
    if (this.active !== session) return;
    this.stop(session.owner, false);
    session.update(problem ? {phase:"error", problem} : {phase:"idle"});
  }
  speak(owner: symbol, lines: readonly string[], language: Language, update: Session["update"]) {
    const session = this.begin(owner, update);
    const { synth, makeUtterance } = this.platform();
    const chunks = speechChunks(lines);
    if (!synth || !chunks.length) {this.finish(session,"noSynthesis"); return;}
    const canPause = typeof synth.pause === "function" && typeof synth.resume === "function";
    let timer: ReturnType<typeof setTimeout> | undefined;
    let utterance: SpeechSynthesisUtterance | undefined;
    let waiting = false, index = 0, held = false;
    function discardVoiceListener() {
      if (waiting) synth?.removeEventListener?.("voiceschanged", discover);
      waiting = false;
    }
    session.cleanup = () => {
      clearTimeout(timer);
      discardVoiceListener();
      if (utterance) {
        utterance.onend = utterance.onerror = utterance.onstart = utterance.onpause = utterance.onresume = null;
        synth.cancel();
        if (synth.paused && canPause) synth.resume();
        utterance = undefined;
      }
    };
    session.pause = () => {
      if (!canPause || !utterance || held) return;
      try {
        synth.pause();
        if (synth.paused && this.active === session) {held = true; update({phase:"paused",canPause});}
      } catch { /* Stop remains available on engines without pause support. */ }
    };
    session.resume = () => {
      if (!canPause || !utterance || !held) return;
      try {
        synth.resume();
        if (!synth.paused && this.active === session) {held = false; update({phase:"playing",canPause});}
      } catch { this.finish(session,"interrupted"); }
    };
    const play = (voice: SpeechSynthesisVoice) => {
      if (this.active !== session) return;
      if (index === chunks.length) {this.finish(session); return;}
      try {
        const u = makeUtterance(chunks[index++]);
        utterance = u;
        u.lang = voice.lang;
        u.voice = voice;
        u.rate = 0.94;
        const current = () => this.active === session && utterance === u;
        u.onstart = () => {
          if (current()) {clearTimeout(timer); update({phase:"playing",canPause});}
        };
        u.onpause = () => {if (current()) { held = true; update({phase:"paused",canPause}); }};
        u.onresume = () => {if (current()) { held = false; update({phase:"playing",canPause}); }};
        u.onend = () => {
          if (!current()) return;
          clearTimeout(timer);
          utterance = undefined;
          play(voice);
        };
        u.onerror = () => {if (current()) this.finish(session,"interrupted");};
        timer = setTimeout(() => {if (current()) this.finish(session,"startTimeout");}, 8000);
        synth.speak(u);
      } catch { this.finish(session,"interrupted"); }
    };
    const findVoice = () => {
      if (this.active !== session) return false;
      const voice = selectVoice(synth.getVoices(),language);
      if (!voice) return false;
      clearTimeout(timer);
      discardVoiceListener();
      play(voice);
      return true;
    };
    function discover() {findVoice();}
    if (!findVoice()) {
      waiting = true;
      // Voice discovery may emit multiple partial lists. Wait for the requested base language.
      synth.addEventListener?.("voiceschanged",discover);
      timer = setTimeout(() => {if (!findVoice()) this.finish(session,"missingVoice");}, 1700);
    }
  }
  async cloud(owner: symbol, dose: CloudDose, update: Session["update"]) {
    const session = this.begin(owner,update);
    const request = new AbortController();
    const deadline = setTimeout(() => this.finish(session,"cloudDelivery"),18000);
    let audio: HTMLAudioElement | undefined, url: string | undefined;
    session.cleanup = () => {
      clearTimeout(deadline);
      request.abort();
      if (audio) {
        audio.onplaying = audio.onpause = audio.onerror = audio.onended = null;
        audio.pause();
      }
      if (url) URL.revokeObjectURL(url);
    };
    let problem: SpeechLabel = "cloudDelivery";
    try {
      const response = await fetch("/api/card-audio", {
        method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(dose),signal:request.signal,
      });
      if (this.active !== session) return;
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (response.status === 429) problem = "cloudQuota";
        else if (data.error?.code === "AUDIO_INVALID") problem = "cloudFormat";
        else if (["KEY_NOT_CONFIGURED","UNAVAILABLE"].includes(data.error?.code)) problem = "cloudUnavailable";
        else if (data.error?.code === "AUDIO_UNAVAILABLE") problem = "cloudProvider";
        this.finish(session,problem);
        return;
      }
      const blob = await response.blob();
      if (this.active !== session) return;
      clearTimeout(deadline);
      if (!blob.size || blob.type.split(";")[0] !== "audio/wav") {this.finish(session,"cloudFormat"); return;}
      problem = "cloudPlayback";
      url = URL.createObjectURL(blob);
      audio = new Audio(url);
      audio.onended = () => this.finish(session);
      audio.onerror = () => this.finish(session, audio?.error?.code === 3 || audio?.error?.code === 4 ? "cloudFormat" : "cloudPlayback");
      audio.onplaying = () => { if (this.active === session) update({phase:"playing",canPause:true}); };
      audio.onpause = () => { if (this.active === session && !audio?.ended) update({phase:"paused",canPause:true}); };
      session.pause = () => audio?.pause();
      session.resume = () => {void audio?.play().catch(() => this.finish(session,"cloudPlayback"));};
      await audio.play();
    } catch { this.finish(session,problem); }
  }
}
export const narration = new NarrationController();
