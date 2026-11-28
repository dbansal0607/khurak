"use client";
import {
  Bell,
  Check,
  ChevronDown,
  Clock3,
  Fingerprint,
  HandHeart,
  Moon,
  Phone,
  Sun,
  Sunrise,
} from "lucide-react";
import { markers, spokenLine, type Card, type Section } from "@/lib/domain";
import { languageOf, pick, type Language } from "@/lib/language";
import {
  futureClocks,
  occurrenceId,
  withinTrackingWindow,
} from "@/lib/tracking";
import { Listen } from "./Speech";
import { ReminderPanel } from "./ReminderPanel";
import { useDoseJournal } from "./useDoseJournal";
import styles from "./Wallet.module.css";

const icons = {
  morning: Sunrise,
  afternoon: Sun,
  night: Moon,
  clock: Clock3,
  prn: HandHeart,
};
const timing: Record<Section, [string, string, string]> = {
  morning: ["Morning", "सुबह", "Subah"],
  afternoon: ["Afternoon", "दोपहर", "Dopahar"],
  night: ["Night", "रात", "Raat"],
  clock: ["At the reviewed time", "तय समय पर", "Tay samay par"],
  prn: ["As needed", "ज़रूरत पड़ने पर", "Zaroorat padne par"],
};
const romanShapes = ["Gola", "Trikon", "Varg", "Heera", "Taara", "Shatkon"];

export function Marker({
  number,
  hindi = false,
  language = hindi ? "hi" : "en",
}: {
  number: number;
  hindi?: boolean;
  language?: Language;
}) {
  const [en, hi, glyph, color] = markers[number - 1];
  const shape = pick(language, en, hi, romanShapes[number - 1]);
  return (
    <span
      className="marker"
      aria-label={
        pick(language, "Medicine", "दवा", "Dawai") +
        " " +
        number +
        " · " +
        shape
      }
    >
      <b style={{ color }} aria-hidden="true">
        {glyph}
      </b>
      <strong>{number}</strong>
      <span>{shape}</span>
    </span>
  );
}
export function patientDate(
  at: number,
  language: Language,
  options: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat(
    language === "hi" ? "hi-IN" : "en-IN",
    options,
  ).format(at);
}
export function PatientCard({
  card,
  preview = false,
  cloudToken,
  trackingId,
}: {
  card: Card;
  preview?: boolean;
  cloudToken?: string;
  trackingId?: string;
}) {
  const language = languageOf(card.locale);
  const t = (en: string, hi: string, hinglish: string) =>
    pick(language, en, hi, hinglish);
  const state = useDoseJournal(
    card,
    preview ? undefined : trackingId,
    language,
  );
  const { journal, now } = state;
  const date = now === null ? null : new Date(now);
  const clocks =
    now === null
      ? []
      : futureClocks(card, now).filter((d) => !journal?.taken(d.id));
  const lines = card.medicines.flatMap((m) =>
    m.instructions.map((d) => spokenLine(m, d, language)),
  );
  const mode =
    card.mode === "demo"
      ? t("Demo mode", "डेमो मोड", "Demo mode")
      : card.mode === "gemini"
        ? "Gemini"
        : t("Local extraction", "स्थानीय निष्कर्षण", "Local extraction");
  const thanks = t(
    "Thank you for recording your dose.",
    "शाबाश! आपने अपनी खुराक लेने की पुष्टि की है।",
    "Shabash! Aapne apni dose lene ki pushti ki hai.",
  );
  if (now !== null && now >= card.expiresAt) {
    return (
      <article className="patient-card">
        <h2>
          {t(
            "This card has expired",
            "इस कार्ड की अवधि समाप्त हो गई है",
            "Is card ki avadhi khatam ho gayi hai",
          )}
        </h2>
        <p>
          {t(
            "Ask the pharmacist for a fresh card.",
            "फ़ार्मासिस्ट से नया कार्ड माँगें।",
            "Pharmacist se naya card maangein.",
          )}
        </p>
      </article>
    );
  }
  return (
    <article
      lang={language === "hinglish" ? "hi-Latn" : language}
      className={"patient-card " + styles.wallet + (preview ? " preview" : "")}
    >
      <div className={styles.intro}>
        <div>
          <span className={styles.provenance}>
            {mode} · {t("English", "हिन्दी", "Hinglish")}
          </span>
          <h2>
            {t("Your medicine card", "आपका दवा कार्ड", "Aapka dawai card")}
          </h2>
        </div>
        {lines.length > 0 && (
          <Listen
            language={language}
            lines={lines}
            label={t(
              "Listen to all instructions",
              "सभी निर्देश सुनिए",
              "Saare nirdesh suniye",
            )}
          />
        )}
      </div>
      {date && (
        <p className={styles.today}>
          {patientDate(date.getTime(), language, {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      )}
      {state.alerts.length > 0 && (
        <aside className={styles.alert} role="status">
          <Bell aria-hidden="true" />{" "}
          <strong>
            {t("Dose reminder", "खुराक का अनुस्मारक", "Dose reminder")}
          </strong>
          {state.alerts.map((r) => {
            const m = card.medicines.find((v) => v.number === r.number)!;
            return (
              <p key={r.id}>
                {m.name} · {m.instructions[r.index].time}
              </p>
            );
          })}
          <button type="button" className="secondary" onClick={state.dismiss}>
            {t("Dismiss", "बंद करें", "Band karein")}
          </button>
        </aside>
      )}
      {card.medicines.map((m) => {
        const next = clocks.find((c) => c.number === m.number);
        const trackToday =
          date && now !== null && journal && withinTrackingWindow(card, m, now);
        return (
          <section
            key={m.number}
            className={styles.medicine}
            aria-label={m.name}
          >
            <header className={styles.identity}>
              <Marker number={m.number} language={language} />
              <h3>
                {m.name ||
                  t(
                    "Medicine name pending",
                    "दवा का नाम भरना बाकी है",
                    "Dawai ka naam baaki hai",
                  )}
              </h3>
              {m.strength && <p className={styles.strength}>{m.strength}</p>}
            </header>
            {next && (
              <p className={styles.next}>
                <Clock3 aria-hidden="true" />
                <span>
                  {t("Next scheduled time", "अगला तय समय", "Agla tay samay")}{" "}
                  <strong>
                    {patientDate(next.at, language, {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                      hourCycle: "h23",
                    })}
                  </strong>
                </span>
              </p>
            )}
            {m.instructions.map((d, i) => {
              const Icon = icons[d.section];
              const title = d.time
                ? d.time + t("", " बजे", " baje")
                : t(...timing[d.section]);
              const taken = date
                ? journal?.taken(occurrenceId(date, m.number, i))
                : null;
              const status = taken
                ? t(
                    "Reported taken",
                    "लेने की पुष्टि दर्ज",
                    "Lene ki pushti darj",
                  )
                : d.section === "prn"
                  ? t(
                      "Only as directed",
                      "बताई गई शर्त पर",
                      "Bataayi gayi shart par",
                    )
                  : trackToday
                    ? t(
                        "No entry yet today",
                        "आज अभी दर्ज नहीं",
                        "Aaj abhi darj nahi",
                      )
                    : t(
                        "Reviewed schedule",
                        "जाँचा गया समय",
                        "Jaancha gaya samay",
                      );
              return (
                <div key={i} className={"dose-card " + styles.dose}>
                  <div className={styles.doseHead}>
                    <strong>
                      <Icon aria-hidden="true" />
                      {title}
                    </strong>
                    <span className={styles.status}>
                      {taken && <Check size={18} aria-hidden="true" />}
                      {status}
                    </span>
                  </div>
                  <p className={styles.direction}>
                    {d.text ||
                      t(
                        "Directions need review.",
                        "निर्देश की जाँच बाकी है।",
                        "Nirdesh ki jaanch baaki hai.",
                      )}
                  </p>
                  <Listen
                    lines={[spokenLine(m, d, language)]}
                    language={language}
                    cloud={
                      cloudToken
                        ? { token: cloudToken, number: m.number, occurrence: i }
                        : undefined
                    }
                  />
                  {trackToday && d.section !== "prn" && (
                    <div className={styles.completion}>
                      <label>
                        <input
                          type="checkbox"
                          checked={!!taken}
                          onChange={(e) =>
                            state.mark(m, i, e.target.checked, date)
                          }
                        />
                        {t(
                          "I took this dose",
                          "मैंने दवाई ले ली",
                          "Maine dawai le li",
                        )}
                      </label>
                      {taken && (
                        <div className={styles.receipt}>
                          <p role="status">{thanks}</p>
                          <p>
                            {t("Recorded at", "दर्ज समय", "Darj samay")}{" "}
                            <time dateTime={new Date(taken).toISOString()}>
                              {patientDate(taken, language, {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </time>{" "}
                            ·{" "}
                            {t(
                              "Uncheck to undo.",
                              "सुधारने के लिए निशान हटाएँ।",
                              "Sudhaarne ke liye tick hataayein.",
                            )}
                          </p>
                          <Listen
                            lines={[thanks]}
                            language={language}
                            label={t(
                              "Hear confirmation",
                              "पुष्टि सुनिए",
                              "Pushti suniye",
                            )}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <details className={styles.details}>
              <summary>
                <Fingerprint aria-hidden="true" />
                {t("Package details", "पैकेट का मिलान", "Packet ka milaan")}
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <p>
                {t(
                  "Match this number and shape on the printed package label.",
                  "पैकेट पर छपे लेबल से यह नंबर और आकार मिलाएँ।",
                  "Packet ke printed label se yeh number aur aakaar milaayein.",
                )}
              </p>
              <Marker number={m.number} language={language} />{" "}
              <strong>
                {m.name} {m.strength}
              </strong>
            </details>
          </section>
        );
      })}
      {journal && card.createdAt && now !== null && (
        <>
          <ReminderPanel
            card={card}
            state={state}
            language={language}
            clocks={clocks}
          />
          <p className={styles.privacy}>
            {journal.persistent
              ? t(
                  "Checkmarks and reminder settings stay in this browser. Other devices and your pharmacist cannot see them.",
                  "निशान और अनुस्मारक इसी ब्राउज़र में रहते हैं। दूसरे डिवाइस और आपके फ़ार्मासिस्ट इन्हें नहीं देख सकते।",
                  "Tick aur reminder settings isi browser mein rehte hain. Doosre devices aur aapke pharmacist inhein nahi dekh sakte.",
                )
              : t(
                  "Browser storage is unavailable. Checkmarks and settings last for this open page only.",
                  "ब्राउज़र में सहेजना उपलब्ध नहीं है। निशान और सेटिंग्स केवल यह पेज खुला रहने तक रहेंगी।",
                  "Browser mein save nahi ho raha. Tick aur settings sirf yeh page khula rehne tak rahengi.",
                )}
          </p>
        </>
      )}
      {card.pharmacistPhone && (
        <a className="primary" href={"tel:" + card.pharmacistPhone}>
          <Phone size={21} aria-hidden="true" />
          {t(
            "Call the pharmacist",
            "फ़ार्मासिस्ट को फ़ोन करें",
            "Pharmacist ko phone karein",
          )}
        </a>
      )}
      <p className={styles.privacy}>
        {t(
          "Fictional demonstration. Check the prescription and medicine package with your pharmacist.",
          "काल्पनिक उदाहरण। पर्चे और दवा के पैकेट की जाँच अपने फ़ार्मासिस्ट से कराएँ।",
          "Kalpanik misaal. Parche aur dawai ke packet ki jaanch apne pharmacist se karaayein.",
        )}
      </p>
    </article>
  );
}
