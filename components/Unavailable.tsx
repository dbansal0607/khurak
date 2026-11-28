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
      <h1>
        {retry
          ? t(
              "Temporarily unavailable",
              "अभी उपलब्ध नहीं है",
              "Abhi uplabdh nahi hai",
            )
          : t(
              "Card unavailable",
              "कार्ड उपलब्ध नहीं है",
              "Card uplabdh nahi hai",
            )}
      </h1>
      <p>
        {retry
          ? t(
              "Check the connection and try again.",
              "कनेक्शन जाँचकर फिर कोशिश करें।",
              "Connection jaanchkar phir koshish karein.",
            )
          : t(
              "The link may have expired or this private draft belongs to a different browser. Ask the pharmacist for a fresh card.",
              "लिंक की अवधि समाप्त हो सकती है या यह ड्राफ़्ट किसी दूसरे ब्राउज़र का है। फ़ार्मासिस्ट से नया कार्ड माँगें।",
              "Link expire ho sakta hai ya draft doosre browser ka hai. Pharmacist se naya card maangein.",
            )}
      </p>
      {retry ? (
        <button className="primary" onClick={retry}>
          {t("Try again", "फिर कोशिश करें", "Phir koshish karein")}
        </button>
      ) : (
        <Link href="/">
          {t("Return to Khurak", "ख़ुराक पर लौटें", "Khurak par lautein")}
        </Link>
      )}
    </main>
  );
}
