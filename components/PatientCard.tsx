"use client";
import { useEffect, useState, type CSSProperties } from "react";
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
  Sunset,
} from "lucide-react";
import {
  localizeCard,
  markers,
  shapeLabel,
  spokenLine,
  timingLabel,
  type Card,
} from "@/lib/domain";
import { languageLabels, ui } from "@/lib/ui-copy";
import {
  htmlLanguage,
  languageOf,
  languages,
  pick,
  type Language,
} from "@/lib/language";
import {
  futureClocks,
  occurrenceId,
  withinTrackingWindow,
} from "@/lib/tracking";
import { Listen } from "./Speech";
import { ReminderPanel } from "./ReminderPanel";
import { PackagePhoto } from "./PackagePhoto";
import { ShapeGlyph } from "./PackageFormVisual";
import { patientCopy } from "./patient-copy";
import { useDoseJournal } from "./useDoseJournal";
import styles from "./Wallet.module.css";

const icons = {
  morning: Sunrise,
  afternoon: Sun,
  evening: Sunset,
  night: Moon,
  clock: Clock3,
  prn: HandHeart,
};

export function Marker({
  number,
  hindi = false,
  language = hindi ? "hi" : "en",
}: {
  number: number;
  hindi?: boolean;
  language?: Language;
}) {
  const shape = shapeLabel(number, language);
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
      <b>
        <ShapeGlyph number={number} size={22} />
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
  cardToken,
}: {
  card: Card;
  preview?: boolean;
  cloudToken?: string;
  trackingId?: string;
  cardToken?: string;
}) {
  const [language, setLanguage] = useState<Language>(() =>
    languageOf(card.locale),
  );
  useEffect(() => {
    setLanguage(languageOf(card.locale));
  }, [card.locale]);
  const activeCard = localizeCard(card, language);
  const t = ui(language);
  const state = useDoseJournal(
    activeCard,
    preview ? undefined : trackingId,
    language,
  );
  const { journal, now } = state;
  const [celebration, setCelebration] = useState<string | null>(null);
  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => setCelebration(null), 800);
    return () => window.clearTimeout(timer);
  }, [celebration]);
  const date = now === null ? null : new Date(now);
  const clocks =
    now === null
      ? []
      : futureClocks(activeCard, now).filter((d) => !journal?.taken(d.id));
  const lines = activeCard.medicines.flatMap((m) =>
    m.instructions.map((d) => spokenLine(m, d, language)),
  );
  const mode =
    activeCard.mode === "demo"
      ? t("Demo mode")
      : activeCard.mode === "gemini"
        ? "Gemini"
        : t("Local extraction");
  const thanks = t("Thank you for recording your dose.");
  let trackableToday = 0;
  let completedToday = 0;
  if (date && now !== null && journal) {
    for (const m of activeCard.medicines) {
      if (!withinTrackingWindow(activeCard, m, now)) continue;
      m.instructions.forEach((d, idx) => {
        if (d.section === "prn") return;
        trackableToday++;
        if (journal.taken(occurrenceId(date, m.number, idx))) completedToday++;
      });
    }
  }
  if (now !== null && now >= activeCard.expiresAt) {
    return (
      <article className="patient-card">
        <h2>{t("This card has expired")}</h2>
        <p>{t("Ask the pharmacist for a fresh card.")}</p>
      </article>
    );
  }
  return (
    <article
      lang={htmlLanguage(language)}
      className={"patient-card " + styles.wallet + (preview ? " preview" : "")}
    >
      <div className={styles.intro}>
        <div>
          <span className={styles.provenance}>
            {mode} · {languageLabels[language]}
          </span>
          <h2>{t("Your medicine card")}</h2>
        </div>
        <div className={styles.introActions}>
          {!preview && (
            <div
              className={"segmented " + styles.langSwitch}
              role="group"
              aria-label={patientCopy(language, "trackerLanguage")}
            >
              {languages.map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={language === code}
                  className={language === code ? "selected" : ""}
                  onClick={() => setLanguage(code)}
                >
                  {languageLabels[code]}
                </button>
              ))}
            </div>
          )}
          {!preview && lines.length > 0 && (
            <Listen
              language={language}
              lines={lines}
              label={t("Listen to all instructions")}
            />
          )}
        </div>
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
      {trackableToday > 0 && (
        <div
          className={styles.progressWrap}
          aria-label={patientCopy(language, "todayProgress")}
        >
          <div className={styles.progressHead}>
            <strong>{patientCopy(language, "todayProgress")}</strong>
            <span>
              {completedToday} / {trackableToday}{" "}
              {patientCopy(language, "ofTaken")}
            </span>
          </div>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-valuenow={completedToday}
            aria-valuemin={0}
            aria-valuemax={trackableToday}
          >
            <div
              className={styles.progressFill}
              style={{
                width: `${Math.round((completedToday / trackableToday) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}
      {state.alerts.length > 0 && (
        <aside className={styles.alert} role="status">
          <Bell aria-hidden="true" /> <strong>{t("Dose reminder")}</strong>
          {state.alerts.map((r) => {
            const m = activeCard.medicines.find((v) => v.number === r.number)!;
            return (
              <div key={r.id}>
                <p>
                  {m.name} ·{" "}
                  {patientDate(r.at, language, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  · {r.offset === 0 ? t("Dose due") : t("Upcoming")}
                </p>
                <div className="share-actions">
                  {r.offset !== 0 && (
                    <>
                      <button
                        className="secondary"
                        onClick={() => state.acknowledge(r)}
                      >
                        {t("Acknowledge reminder")}
                      </button>
                      <button
                        className="secondary"
                        onClick={() => state.snooze(r)}
                      >
                        {t("Snooze 15 minutes")}
                      </button>
                    </>
                  )}
                  <button
                    className="secondary"
                    onClick={() => {
                      if (state.take(r)) setCelebration(r.id);
                    }}
                  >
                    {t("Mark dose taken")}
                  </button>
                  <a href={"#dose-" + r.number + "-" + r.index}>
                    {t("Open dose on card")}
                  </a>
                </div>
              </div>
            );
          })}
          <button type="button" className="secondary" onClick={state.dismiss}>
            {t("Dismiss")}
          </button>
        </aside>
      )}
      {activeCard.medicines.map((m) => {
        const next = clocks.find((c) => c.number === m.number);
        const trackToday =
          date &&
          now !== null &&
          journal &&
          withinTrackingWindow(activeCard, m, now);
        return (
          <section
            key={m.number}
            className={styles.medicine}
            style={
              { "--package-accent": markers[m.number - 1][3] } as CSSProperties
            }
            aria-label={m.name}
          >
            <header className={styles.identity}>
              <div className={styles.identityText}>
                <Marker number={m.number} language={language} />
                <h3>{m.name || t("Medicine name pending")}</h3>
                {m.strength && <p className={styles.strength}>{m.strength}</p>}
              </div>
              <PackagePhoto medicine={m} language={language} />
            </header>
            {(m.foodLabel || m.days) && (
              <div className={styles.medicineFacts}>
                {m.foodLabel && <p>{m.foodLabel}</p>}
                {m.days && (
                  <p>
                    {m.days}{" "}
                    {patientCopy(language, m.days === "1" ? "day" : "days")}
                  </p>
                )}
              </div>
            )}
            {next && (
              <p className={styles.next}>
                <Clock3 aria-hidden="true" />
                <span>
                  {t("Next scheduled time")}{" "}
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
                ? d.time + t("")
                : timingLabel(d.section, language);
              const taken = date
                ? journal?.taken(occurrenceId(date, m.number, i))
                : null;
              const status = taken
                ? t("Reported taken")
                : d.section === "prn"
                  ? t("Only as directed")
                  : trackToday
                    ? t("No entry yet today")
                    : t("Reviewed schedule");
              return (
                <div
                  key={i}
                  id={"dose-" + m.number + "-" + i}
                  className={"dose-card " + styles.dose}
                >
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
                    {(d.section !== "prn" && d.quantity
                      ? d.quantity
                      : d.text) || t("Directions need review.")}
                  </p>
                  {d.reminderTime && d.section !== "prn" && (
                    <p className={styles.privacy}>
                      {t("Dose reminder")} · {d.reminderTime + t("")}
                    </p>
                  )}
                  {!preview && (
                    <Listen
                      lines={[spokenLine(m, d, language)]}
                      language={language}
                      cloud={
                        cloudToken
                          ? {
                              token: cloudToken,
                              number: m.number,
                              occurrence: i,
                            }
                          : undefined
                      }
                    />
                  )}
                  {trackToday && d.section !== "prn" && (
                    <div className={styles.completion}>
                      <label>
                        <input
                          type="checkbox"
                          checked={!!taken}
                          onChange={(e) => {
                            const newlyRecorded = state.mark(
                              m,
                              i,
                              e.target.checked,
                              date,
                            );
                            setCelebration(
                              newlyRecorded && journal.persistent
                                ? occurrenceId(date, m.number, i)
                                : null,
                            );
                          }}
                        />
                        {t("I took this dose")}
                      </label>
                      {taken && (
                        <div className={styles.receipt}>
                          {date &&
                            celebration === occurrenceId(date, m.number, i) && (
                              <div
                                className={styles.celebration}
                                aria-hidden="true"
                                data-dose-burst
                              >
                                <Check size={22} />
                                {[0, 1, 2, 3, 4, 5].map((n) => (
                                  <i
                                    key={n}
                                    style={
                                      {
                                        "--angle": n * 60 + "deg",
                                      } as CSSProperties
                                    }
                                  />
                                ))}
                              </div>
                            )}
                          <p role="status">{thanks}</p>
                          <p>
                            {t("Recorded at")}{" "}
                            <time dateTime={new Date(taken).toISOString()}>
                              {patientDate(taken, language, {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </time>{" "}
                            · {t("Uncheck to undo.")}
                          </p>
                          <Listen
                            lines={[thanks]}
                            language={language}
                            label={t("Hear confirmation")}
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
                {t("Package details")}
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <p>{patientCopy(language, "match")}</p>
              <Marker number={m.number} language={language} />{" "}
              <strong>
                {m.name} {m.strength}
              </strong>
              {m.notes && <p className={styles.direction}>{m.notes}</p>}
            </details>
          </section>
        );
      })}
      {journal && activeCard.createdAt && now !== null && (
        <>
          <ReminderPanel
            card={activeCard}
            state={state}
            language={language}
            clocks={clocks}
            cardToken={cardToken}
          />
          <p className={styles.privacy}>
            {journal.persistent
              ? t(
                  "Checkmarks and reminder settings stay in this browser. Other devices and your pharmacist cannot see them.",
                )
              : t(
                  "Browser storage is unavailable. Checkmarks and settings last for this open page only.",
                )}
          </p>
        </>
      )}
      {activeCard.pharmacistPhone && (
        <a className="primary" href={"tel:" + activeCard.pharmacistPhone}>
          <Phone size={21} aria-hidden="true" />
          {t("Call the pharmacist")}
        </a>
      )}
      <p className={styles.privacy}>
        {t(
          "Fictional demonstration. Check the prescription and medicine package with your pharmacist.",
        )}
      </p>
    </article>
  );
}
