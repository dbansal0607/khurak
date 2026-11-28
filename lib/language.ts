export const languages = ["hi", "en", "hinglish"] as const;
export type Language = (typeof languages)[number];

export function languageOf(value: unknown): Language {
  return value === "en" || value === "hinglish" ? value : "hi";
}

export function pick(language: Language, en: string, hi: string, hinglish: string): string {
  return { en, hi, hinglish }[language];
}

export function htmlLanguage(language: Language) {
  return { hi: "hi", en: "en-IN", hinglish: "hi-Latn" }[language];
}
