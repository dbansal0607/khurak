"use client";
import { useState } from "react";
import { Printer, Copy, Send, ExternalLink } from "lucide-react";
import { type Card, shareUrl } from "@/lib/domain";
import { Workspace } from "./Workspace";
import { Marker, PatientCard } from "./PatientCard";
import { useContacts } from "./ContactContext";
export function Handoff({ card, url, draftId }: { card: Card; url: string; draftId:string }) {
  const contacts=useContacts();
  const [patient,setPatient]=useState(contacts.draftId===draftId?contacts.patient:"");
  const [message, setMessage] = useState("");
  const publicLink =
    url.startsWith("https:") &&
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
  const wa = shareUrl(url, patient);
  return (
    <Workspace
      step={2}
      title="Your card is ready"
      intro="Print one label for each package, then send the reviewed card to the patient."
    >
      <div className="editor-grid">
        <div className="stack">
          <section className="panel">
            <div className="panel-title">
              <span className="tile">
                <Printer />
              </span>
              <h2>Package labels</h2>
            </div>
            <p>
              Cut out one label per outer package. Keep the original name,
              strength, batch and expiry visible.
            </p>
            <div className="label-sheet">
              {card.medicines.map((m) => (
                <div className="print-label" key={m.number}>
                  <Marker number={m.number} hindi />
                  <strong>
                    {m.name} {m.strength}
                  </strong>
                </div>
              ))}
            </div>
            <button className="secondary" onClick={() => window.print()}>
              <Printer size={17} /> Print labels
            </button>
          </section>
          <PatientCard card={card} />
        </div>
        <aside className="panel share-box">
          <h2>Share patient card</h2>
          <p>
            Anyone with this link can read it until{" "}
            {new Intl.DateTimeFormat("en-IN", {
              dateStyle: "medium",
              timeZone: "Asia/Kolkata",
            }).format(card.expiresAt)}
            .
          </p>
          <label>
            Card link
            <input readOnly value={url} onFocus={(e) => e.target.select()} />
          </label>
          <div className="share-actions">
            <button
              className="secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setMessage("Link copied.");
                } catch {
                  setMessage("Select the link above and copy it.");
                }
              }}
            >
              <Copy size={16} /> Copy
            </button>
            <a
              className="secondary"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={16} /> Open
            </a>
          </div>
          <label>
            Patient WhatsApp number <small>optional</small>
            <input
              type="tel"
              value={patient}
              placeholder="+91…"
              onChange={(e) => setPatient(e.target.value)}
            />
          </label>
          {publicLink && wa ? (
            <a className="primary" href={wa} target="_blank" rel="noreferrer">
              <Send size={17} /> Open WhatsApp
            </a>
          ) : (
            <button className="primary" disabled>
              Open WhatsApp
            </button>
          )}
          <small>
            {!publicLink
              ? "On this computer only. Use the public HTTPS deployment to share across devices."
              : !wa
                ? "Use an international number with its country code."
                : "WhatsApp opens a prepared message. You choose when to send it."}
          </small>
          <p role="status">{message}</p>
        </aside>
      </div>
    </Workspace>
  );
}
