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
    if (skip) skip.textContent = ui(language)("Skip to content");
  }, [language]);
  const t = ui(language);
  return (
    <>
      <header className="top">
        <div className="top-inner">
          <Link href="/" className="brand" aria-label={t("Khurak home")}>
            <img src="/khurak-mark.svg" alt="" width="42" height="42" />
            <span>
              Khurak<span className="brand-dot">.</span>
            </span>
          </Link>
          <span className="head-divider" />
          <span className="workspace-name">
            {patient ? t("Patient card") : t("Pharmacist workspace")}
          </span>
          <button
            type="button"
            className="help"
            onClick={() => guide.current?.showModal()}
          >
            <CircleHelp size={17} />
            {t("Quick guide")}
          </button>
        </div>
      </header>
      <dialog ref={guide} className="dialog" aria-labelledby="khurak-guide">
        <div className="dialog-top">
          <BookOpen />
          <button
            autoFocus
            aria-label={t("Close guide")}
            onClick={() => guide.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2 id="khurak-guide">{t("Using Khurak")}</h2>
        {patient ? (
          <p>
            {t(
              "Match the number and shape on the card to the label on your package. Tap Listen to hear the reviewed directions when a matching voice is available.",
            )}
          </p>
        ) : (
          <ol className="guide-list">
            <li>
              <strong>{t("Bolo · Dictate")}</strong>{" "}
              {t(
                "Speak into the transcript field using Wispr Flow or the browser mic, or type the instructions.",
              )}
            </li>
            <li>
              <strong>{t("Check · Review")}</strong>{" "}
              {t(
                "Compare every dose with the fictional prescription and package, then check the patient preview.",
              )}
            </li>
            <li>
              <strong>{t("Bhejo · Share")}</strong>{" "}
              {t(
                "Print one label per package. Share the seven-day card link with the patient.",
              )}
            </li>
          </ol>
        )}
        <button className="primary" onClick={() => guide.current?.close()}>
          {t("Got it")}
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
      title: t("Bolo"),
      desc: t("Capture instructions"),
      icon: Mic,
    },
    {
      title: t("Check"),
      desc: t("Review medicines"),
      icon: ClipboardCheck,
    },
    {
      title: t("Bhejo"),
      desc: t("Print and share"),
      icon: Send,
    },
  ];
  return (
    <ol className="steps" aria-label={t("Card creation progress")}>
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
              {t("Identify each medicine, understand each dose")}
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
        {t("Fictional demonstration. Khurak does not provide medical advice.")}
      </span>
    </footer>
  );
}
