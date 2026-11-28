"use client";
import { useRef, useState } from "react";
import { Printer, Copy, Send, ExternalLink } from "lucide-react";
import type { Card } from "@/lib/domain";
import { languageOf } from "@/lib/language";
import { ui } from "@/lib/ui-copy";
import { publicCardUrl, whatsappUrl } from "@/lib/sharing";
import { Workspace } from "./Workspace";
import { Marker, PatientCard } from "./PatientCard";
import { useContacts } from "./ContactContext";

export function Handoff({
  card,
  url,
  draftId,
}: {
  card: Card;
  url: string;
  draftId: string;
}) {
  const contacts = useContacts();
  const language = languageOf(card.locale);
  const t = ui(language);
  const [patient, setPatient] = useState(
    contacts.draftId === draftId ? contacts.patient : "",
  );
  const [message, setMessage] = useState("");
  const linkField = useRef<HTMLInputElement>(null);
  const canShare = publicCardUrl(url);
  const shareLabel = t(
    "Send on WhatsApp",
    "WhatsApp पर भेजें",
    "WhatsApp pe Bhejein",
  );
  const wa = whatsappUrl(
    patient,
    url,
    t(
      "Your Khurak medicine card",
      "आपका ख़ुराक दवा कार्ड",
      "Aapka Khurak dawai card",
    ),
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage(t("Link copied.", "लिंक कॉपी हो गया।", "Link copy ho gaya."));
    } catch {
      linkField.current?.focus();
      linkField.current?.select();
      setMessage(
        t(
          "The link is selected. Use your device’s Copy command.",
          "लिंक चुन लिया है। डिवाइस पर कॉपी करें।",
          "Link select ho gaya. Apne device par Copy karein.",
        ),
      );
    }
  }
  return (
    <Workspace
      step={2}
      language={language}
      title={t(
        "Your card is ready",
        "आपका कार्ड तैयार है",
        "Aapka card taiyaar hai",
      )}
      intro={t(
        "Print one label for each package and share the reviewed card.",
        "हर पैक के लिए एक लेबल छापें और जाँचा हुआ कार्ड साझा करें।",
        "Har pack ka ek label print karein aur jaancha hua card share karein.",
      )}
    >
      <div className="editor-grid">
        <div className="stack">
          <section className="panel">
            <div className="panel-title">
              <span className="tile">
                <Printer />
              </span>
              <h2>{t("Package labels", "पैक के लेबल", "Pack ke labels")}</h2>
            </div>
            <p>
              {t(
                "Keep the original name, strength, batch and expiry visible.",
                "पैक का मूल नाम, ताकत, बैच और समाप्ति तिथि दिखती रहनी चाहिए।",
                "Pack ka asli naam, strength, batch aur expiry dikhte rehne dein.",
              )}
            </p>
            <div className="label-sheet">
              {card.medicines.map((m) => (
                <div className="print-label" key={m.number}>
                  <Marker number={m.number} language={language} />
                  <strong>
                    {m.name} {m.strength}
                  </strong>
                </div>
              ))}
            </div>
            <button className="secondary" onClick={() => window.print()}>
              <Printer size={17} />
              {t("Print labels", "लेबल छापें", "Labels print karein")}
            </button>
          </section>
          <PatientCard card={card} />
        </div>
        <aside className="panel share-box">
          <h2>
            {t(
              "Share patient card",
              "मरीज़ का कार्ड साझा करें",
              "Patient ka card share karein",
            )}
          </h2>
          <p>
            {t(
              "Anyone with this link can open the card until",
              "यह लिंक जिसके पास है वह कार्ड इस समय तक खोल सकता है",
              "Jiske paas yeh link hai woh card is samay tak khol sakta hai",
            )}{" "}
            {new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "Asia/Kolkata",
            }).format(card.expiresAt)}{" "}
            IST.
          </p>
          <label>
            {t("Card link", "कार्ड लिंक", "Card link")}
            <input
              ref={linkField}
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <div className="share-actions">
            <button className="secondary" onClick={copy}>
              <Copy size={16} />
              {t("Copy link", "लिंक कॉपी करें", "Link copy karein")}
            </button>
            <a
              className="secondary"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={16} />
              {t("Open card", "कार्ड खोलें", "Card kholein")}
            </a>
          </div>
          <label>
            {t(
              "Patient WhatsApp number (optional)",
              "मरीज़ का WhatsApp नंबर (वैकल्पिक)",
              "Patient ka WhatsApp number (optional)",
            )}
            <input
              type="tel"
              value={patient}
              placeholder="+91…"
              onChange={(e) => setPatient(e.target.value)}
            />
          </label>
          {wa ? (
            <a className="primary" href={wa} target="_blank" rel="noreferrer">
              <Send size={17} />
              {shareLabel}
            </a>
          ) : (
            <button className="primary" disabled>
              {shareLabel}
            </button>
          )}
          <small>
            {!canShare
              ? t(
                  "Local preview. A public HTTPS deployment is required to share this card across devices.",
                  "स्थानीय कार्ड। दूसरे डिवाइस पर भेजने के लिए सार्वजनिक HTTPS लिंक चाहिए।",
                  "Local preview. Doosre device par bhejne ke liye public HTTPS link chahiye.",
                )
              : !wa
                ? t(
                    "Check the mobile number and country code.",
                    "मोबाइल नंबर और देश कोड जाँचें।",
                    "Mobile number aur country code jaanchein.",
                  )
                : t(
                    "WhatsApp opens a prepared message. Press Send using the WhatsApp account already signed in.",
                    "WhatsApp में संदेश तैयार खुलेगा। जिस खाते में लॉग इन हैं, उससे भेजें दबाएँ।",
                    "WhatsApp mein message taiyaar khulega. Jis account mein login hain usse Send dabaayein.",
                  )}
          </small>
          <p role="status">{message}</p>
        </aside>
      </div>
    </Workspace>
  );
}
