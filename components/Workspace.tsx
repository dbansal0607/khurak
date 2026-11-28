"use client";
import { useRef, type ReactNode } from "react";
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

export function Header({ patient = false }: { patient?: boolean }) {
  const guide = useRef<HTMLDialogElement>(null);
  return (
    <>
      <header className="top">
        <div className="top-inner">
          <Link href="/" className="brand" aria-label="Khurak home">
            <img src="/khurak-mark.svg" alt="" width="42" height="42" />
            <span>
              Khurak<span className="brand-dot">.</span>
            </span>
          </Link>
          <span className="head-divider" />
          <span className="workspace-name">
            {patient ? "Patient card" : "Pharmacist workspace"}
          </span>
          <button className="help" onClick={() => guide.current?.showModal()}>
            <CircleHelp size={17} /> Quick guide
          </button>
        </div>
      </header>
      <dialog ref={guide} className="dialog">
        <div className="dialog-top">
          <BookOpen />
          <button
            aria-label="Close guide"
            autoFocus
            onClick={() => guide.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2>Using Khurak</h2>
        <ol className="guide-list">
          <li>
            <strong>Bolo · Dictate</strong> Focus the transcript field and use
            Wispr Flow, the browser microphone or a listed sample.
          </li>
          <li>
            <strong>Check · Review</strong> Compare every dose and package with
            the fictional prescription. Resolve missing details and approve the
            Hindi preview.
          </li>
          <li>
            <strong>Bhejo · Share</strong> Print matching package labels. Share
            the seven-day card link with the patient.
          </li>
        </ol>
        <button className="primary" onClick={() => guide.current?.close()}>
          Got it
        </button>
      </dialog>
    </>
  );
}
const steps = [
  { title: "Bolo", desc: "Capture instructions", icon: Mic },
  { title: "Check", desc: "Review medicines", icon: ClipboardCheck },
  { title: "Bhejo", desc: "Print & share", icon: Send },
];
export function Steps({ active }: { active: number }) {
  return (
    <ol className="steps" aria-label="Card creation progress">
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
}: {
  step: number;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <>
      <Header />
      <main id="main" className="wrap">
        <section className="hero">
          <div className="hero-copy">
            <div lang="hi" className="hero-tag">
              हर दवाई की पहचान, हर खुराक की समझ
            </div>
            <h1>{title}</h1>
            <p>{intro}</p>
          </div>
          <div className="hero-art">
            <PackageIllustration />
          </div>
        </section>
        <Steps active={step} />
        {children}
      </main>
      <Footer />
    </>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <ShieldCheck size={16} />
      <span>
        Fictional demonstration. Khurak does not provide medical advice.
      </span>
    </footer>
  );
}
