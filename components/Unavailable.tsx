"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { htmlLanguage, languageOf, type Language } from "@/lib/language";
import { languageLabels, preferenceKey, ui } from "@/lib/ui-copy";

export function Unavailable({ retry }: { retry?: () => void }) {
  const [language, setLanguage] = useState<Language>("hi");
  useEffect(() => {
    try {
      setLanguage(languageOf(localStorage.getItem(preferenceKey)));
    } catch {}
  }, []);
  const t = ui(language);
  return (
    <main id="main" className="narrow panel" lang={htmlLanguage(language)}>
      <select
        aria-label="Language · भाषा"
        value={language}
        onChange={(e) => setLanguage(languageOf(e.target.value))}
      >
        {Object.entries(languageLabels).map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
      <h1>{retry ? t("Temporarily unavailable") : t("Card unavailable")}</h1>
      <p>
        {retry
          ? t("Check the connection and try again.")
          : t(
              "The link may have expired or this private draft belongs to a different browser. Ask the pharmacist for a fresh card.",
            )}
      </p>
      {retry ? (
        <button className="primary" onClick={retry}>
          {t("Try again")}
        </button>
      ) : (
        <Link href="/">{t("Return to Khurak")}</Link>
      )}
    </main>
  );
}
