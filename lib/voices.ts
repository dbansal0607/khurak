import type { Language } from "./language";

export function voiceLocale(language: Language) {
  return language === "en" ? "en-IN" : "hi-IN";
}

export function selectVoice<T extends { lang: string; localService: boolean }>(
  voices: readonly T[],
  language: Language,
): T | undefined {
  const preferred = voiceLocale(language).toLowerCase();
  const base = preferred.split("-")[0];
  const locale = (voice: T) => voice.lang.toLowerCase().replaceAll("_", "-");
  const rank = (voice: T) => Number(locale(voice) === preferred) * 2 + Number(voice.localService);
  return voices
    .filter((voice) => locale(voice).split("-")[0] === base)
    .sort((a, b) => rank(b) - rank(a))[0];
}
