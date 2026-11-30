import { timingLabel, type Card } from "@/lib/domain";
import { htmlLanguage, languageOf } from "@/lib/language";
import { calendarWeeks, trackerRows, type TrackingPeriod } from "@/lib/course-calendar";
import { patientCopy } from "./patient-copy";
import { Marker } from "./PatientCard";
import styles from "./Planner.module.css";

export function MedicinePlanner({card, reference, start, period}: {
  card: Card;
  reference: string;
  start: string;
  period: TrackingPeriod;
}) {
  const language = languageOf(card.locale);
  const label = (key: Parameters<typeof patientCopy>[1]) => patientCopy(language, key);
  const locale = language === "hi" ? "hi-IN" : "en-IN";
  const formatDate = new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
  const formatDay = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const {timed, unspecified, asNeeded} = trackerRows(card.medicines);
  const weeks = timed.length ? calendarWeeks(start, period) : [[]];
  const additional = [
    { title: label("durationUnknown"), rows: unspecified },
    { title: label("prn"), rows: asNeeded },
  ];
  return <article className={styles.planner} data-print-surface="tracker" lang={htmlLanguage(language)}>
    {weeks.map((dates, week) => <section key={week} className={styles.week} data-week={week + 1}>
      <header className={styles.head}>
        <div>
          <p className={styles.brand}>Khurak</p>
          <h2>{label("planner")}</h2>
        </div>
        <div className={styles.ref}><span>{label("cardRef")}</span><strong>{reference}</strong></div>
      </header>
      {dates.length > 0 && <>
        <div className={styles.range}>
          <h3>{label("week")} {week + 1} · {formatDate.format(dates[0].timestamp)} – {formatDate.format(dates[dates.length-1].timestamp)}</h3>
          <small>{label("startDate")} · {formatDate.format(weeks[0][0].timestamp)}</small>
        </div>
        <p className={styles.paper}>{label("paper")}</p>
        <div className={styles.scroll} role="region" aria-label={label("daily")} tabIndex={0}>
          <table aria-label={label("daily")+" · "+label("week")+" "+(week+1)}>
            <colgroup><col className={styles.medicineColumn}/><col span={dates.length}/></colgroup>
            <thead><tr><th scope="col">{label("medicineSlot")}</th>
              {dates.map(d => <th key={d.date} scope="col"><time dateTime={d.date}>{formatDay.format(d.timestamp)}</time><small>{weekday.format(d.timestamp)}</small></th>)}
            </tr></thead>
            <tbody>{timed.map(({medicine:m,dose,days},i) => <tr key={i}>
              <th scope="row">
                <span className={styles.identity}><Marker number={m.number} language={language}/><strong>{m.name} {m.strength}</strong></span>
                <span className={styles.slot}>{dose.time || timingLabel(dose.section, language)} · {dose.quantity || dose.text}</span>
                <small>{[m.foodLabel,days + " " + label(days === 1 ? "day" : "days")].filter(Boolean).join(" · ")}</small>
              </th>
              {dates.map(d => <td key={d.date} data-active={d.day <= days} aria-label={d.day <= days ? label("paperBox") : label("inactive")}>
                {d.day <= days ? <span className={styles.paperBox} aria-hidden="true"/> : <span aria-hidden="true">—</span>}
              </td>)}
            </tr>)}</tbody>
          </table>
        </div>
        {card.medicines.some(m => m.notes) && <div className={styles.additional}>
          <h3>{label("notes")}</h3>
          {card.medicines.filter(m => m.notes).map(m => <p key={m.number}><b>{m.number} · {m.name}</b> — {m.notes}</p>)}
        </div>}
      </>}
      {week === 0 && additional.filter(group => group.rows.length).map(group => <section key={group.title} className={styles.additional}>
        <h3>{group.title}</h3>
        {group.rows.map(({medicine:m,dose},i) => <div key={i} className={styles.direction}>
          <Marker number={m.number} language={language}/><strong>{m.name} {m.strength}</strong>
          <p>{dose.section === "prn" ? dose.text : (dose.time || timingLabel(dose.section,language)) + " · " + dose.text}</p>
        </div>)}
      </section>)}
    </section>)}
  </article>;
}
