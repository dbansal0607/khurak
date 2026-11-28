"use client";
import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import {
  BookOpen,
  Mic,
  ClipboardCheck,
  Send,
  X,
  CircleHelp,
  Check,
  ShieldCheck,
} from "lucide-react";
import { PackageIllustration } from "./PackageIllustration";
import { htmlLanguage, type Language } from "@/lib/language";
import { ui } from "@/lib/ui-copy";

export function Header({
  patient = false,
  language = "hi",
}: {
  patient?: boolean;
  language?: Language;
}) {
  const guide = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    document.documentElement.lang = htmlLanguage(language);
    const skip = document.querySelector(".skip");
    if (skip)
      skip.textContent = ui(language)(
        "Skip to content",
        "मुख्य सामग्री पर जाएँ",
        "Mukhya hissa dekhein",
      );
  }, [language]);
  const t = ui(language);
  return (
    <>
      <header className="top">
        <div className="top-inner">
          <Link
            href="/"
            className="brand"
            aria-label={t(
              "Khurak home",
              "ख़ुराक का मुख्य पृष्ठ",
              "Khurak ka home page",
            )}
          >
            <img src="/khurak-mark.svg" alt="" width="42" height="42" />
            <span>
              Khurak<span className="brand-dot">.</span>
            </span>
          </Link>
          <span className="head-divider" />
          <span className="workspace-name">
            {patient
              ? t("Patient card", "मरीज़ का कार्ड", "Patient ka card")
              : t(
                  "Pharmacist workspace",
                  "फ़ार्मासिस्ट कार्यस्थल",
                  "Pharmacist workspace",
                )}
          </span>
          <button
            type="button"
            className="help"
            onClick={() => guide.current?.showModal()}
          >
            <CircleHelp size={17} />
            {t("Quick guide", "सहायता", "Madad")}
          </button>
        </div>
      </header>
      <dialog ref={guide} className="dialog" aria-labelledby="khurak-guide">
        <div className="dialog-top">
          <BookOpen />
          <button
            autoFocus
            aria-label={t(
              "Close guide",
              "सहायता बंद करें",
              "Madad band karein",
            )}
            onClick={() => guide.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2 id="khurak-guide">
          {t("Using Khurak", "ख़ुराक का उपयोग", "Khurak ka istemaal")}
        </h2>
        {patient ? (
          <p>
            {t(
              "Match the number and shape on the card to the label on your package. Tap Listen to hear the reviewed directions when a matching voice is available.",
              "कार्ड का नंबर और आकार अपने पैक के लेबल से मिलाएँ। आवाज़ उपलब्ध हो तो निर्देश सुनने के लिए ‘सुनिए’ दबाएँ।",
              "Card ka number aur shape apne pack ke label se milaayein. Awaaz uplabdh ho to nirdesh sunne ke liye Suniye dabaayein.",
            )}
          </p>
        ) : (
          <ol className="guide-list">
            <li>
              <strong>
                {t(
                  "Bolo · Dictate",
                  "बोलो · निर्देश दर्ज करें",
                  "Bolo · Nirdesh darj karein",
                )}
              </strong>{" "}
              {t(
                "Speak into the transcript field using Wispr Flow or the browser mic, or type the instructions.",
                "Wispr Flow या ब्राउज़र माइक से बोलें, या निर्देश लिखें।",
                "Wispr Flow ya browser mic se bolein, ya nirdesh likhein.",
              )}
            </li>
            <li>
              <strong>
                {t(
                  "Check · Review",
                  "जाँचें · मिलान करें",
                  "Jaanchein · Milaan karein",
                )}
              </strong>{" "}
              {t(
                "Compare every dose with the fictional prescription and package, then check the patient preview.",
                "हर खुराक को काल्पनिक पर्चे और पैक से मिलाएँ, फिर मरीज़ का कार्ड जाँचें।",
                "Har khurak ko kalpanik parchi aur pack se milaayein, phir patient ka card jaanchein.",
              )}
            </li>
            <li>
              <strong>
                {t(
                  "Bhejo · Share",
                  "भेजो · कार्ड साझा करें",
                  "Bhejo · Card share karein",
                )}
              </strong>{" "}
              {t(
                "Print one label per package. Share the seven-day card link with the patient.",
                "हर पैक का लेबल छापें। सात दिन तक खुलने वाला कार्ड लिंक मरीज़ को भेजें।",
                "Har pack ka label print karein. Saat din tak khulne wala card link patient ko bhejein.",
              )}
            </li>
          </ol>
        )}
        <button className="primary" onClick={() => guide.current?.close()}>
          {t("Got it", "ठीक है", "Theek hai")}
        </button>
      </dialog>
    </>
  );
}

export function Steps({
  active,
  language = "hi",
}: {
  active: number;
  language?: Language;
}) {
  const t = ui(language);
  const steps = [
    {
      title: t("Bolo", "बोलो", "Bolo"),
      desc: t(
        "Capture instructions",
        "निर्देश दर्ज करें",
        "Nirdesh darj karein",
      ),
      icon: Mic,
    },
    {
      title: t("Check", "जाँचें", "Jaanchein"),
      desc: t("Review medicines", "दवाएँ जाँचें", "Dawaiyaan jaanchein"),
      icon: ClipboardCheck,
    },
    {
      title: t("Bhejo", "भेजो", "Bhejo"),
      desc: t("Print and share", "छापें और भेजें", "Print aur share karein"),
      icon: Send,
    },
  ];
  return (
    <ol
      className="steps"
      aria-label={t(
        "Card creation progress",
        "कार्ड बनाने के चरण",
        "Card banaane ke charan",
      )}
    >
      {steps.map((s, i) => (
        <li
          key={s.title}
          className={i === active ? "current" : i < active ? "complete" : ""}
          aria-current={i === active ? "step" : undefined}
        >
          <span className="step-icon">
            {i < active ? <Check size={20} /> : <s.icon size={20} />}
          </span>
          <span>
            <strong>{s.title}</strong>
            <small>{s.desc}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Workspace({
  step,
  title,
  intro,
  children,
  language = "hi",
}: {
  step: number;
  title: string;
  intro: string;
  children: ReactNode;
  language?: Language;
}) {
  const t = ui(language);
  return (
    <div lang={language === "hinglish" ? "hi-Latn" : language}>
      <Header language={language} />
      <main id="main" className="wrap">
        <section className="hero">
          <div className="hero-copy">
            <div className="hero-tag">
              {t(
                "Identify each medicine, understand each dose",
                "हर दवाई की पहचान, हर खुराक की समझ",
                "Har dawai ki pehchaan, har khurak ki samajh",
              )}
            </div>
            <h1>{title}</h1>
            <p>{intro}</p>
          </div>
          <div className="hero-art">
            <PackageIllustration />
          </div>
        </section>
        <Steps active={step} language={language} />
        {children}
      </main>
      <Footer language={language} />
    </div>
  );
}
export function Footer({ language = "hi" }: { language?: Language }) {
  const t = ui(language);
  return (
    <footer className="footer">
      <ShieldCheck size={16} />
      <span>
        {t(
          "Fictional demonstration. Khurak does not provide medical advice.",
          "यह काल्पनिक उदाहरण है। ख़ुराक चिकित्सा सलाह नहीं देता।",
          "Yeh kalpanik example hai. Khurak chikitsa salaah nahi deta.",
        )}
      </span>
    </footer>
  );
}
