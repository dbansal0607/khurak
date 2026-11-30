import { CalendarDays } from "lucide-react";
import { timingLabel, type Card, type Section } from "@/lib/domain";
import { languageOf } from "@/lib/language";
import { patientCopy } from "./patient-copy";
import { Marker } from "./PatientCard";
import styles from "./Planner.module.css";

export function MedicinePlanner({
  card,
  reference,
}: {
  card: Card;
  reference: string;
}) {
  const language = languageOf(card.locale);
  const label = (key: Parameters<typeof patientCopy>[1]) =>
    patientCopy(language, key);
  const scheduled = card.medicines.filter((m) =>
    m.instructions.some((d) => d.section !== "prn"),
  );
  const asNeeded = card.medicines.filter((m) =>
    m.instructions.some((d) => d.section === "prn"),
  );
  const columns: Section[] = [
    "morning",
    "afternoon",
    "evening",
    "night",
    "clock",
  ];
  const visibleColumns = columns.filter((section) =>
    scheduled.some((m) => m.instructions.some((d) => d.section === section)),
  );
  const issued =
    card.createdAt === undefined
      ? undefined
      : new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
          dateStyle: "medium",
          timeZone: "Asia/Kolkata",
        }).format(card.createdAt);
  return (
    <article className={styles.planner} data-print-surface="timetable">
      <header className={styles.head}>
        <div>
          <strong>Khurak.</strong>
          <h2>{label("planner")}</h2>
        </div>
        <CalendarDays size={32} aria-hidden="true" />
      </header>
      <dl className={styles.metadata}>
        {issued && (
          <div>
            <dt>{label("issued")}</dt>
            <dd>{issued}</dd>
          </div>
        )}
        <div>
          <dt>{label("cardRef")}</dt>
          <dd>{reference}</dd>
        </div>
        <div>
          <dt>{label("trackingDate")}</dt>
          <dd className={styles.writeIn}>&nbsp;</dd>
        </div>
      </dl>
      {!!scheduled.length && (
        <>
          <p>{label("paper")}</p>
          <div
            className={styles.scroll}
            role="region"
            aria-label={label("daily")}
            tabIndex={0}
          >
            <table>
              <caption>{label("daily")}</caption>
              <thead>
                <tr>
                  <th scope="col">{label("medicine")}</th>
                  {visibleColumns.map((section) => (
                    <th key={section} scope="col">
                      {section === "clock"
                        ? label("exact")
                        : timingLabel(section, language)}
                    </th>
                  ))}
                  <th scope="col">{label("food")}</th>
                  <th scope="col">{label("duration")}</th>
                </tr>
              </thead>
              <tbody>
                {scheduled.map((m) => (
                  <tr key={m.number}>
                    <th scope="row">
                      <Marker number={m.number} language={language} />
                      <strong>{m.name}</strong>
                      {m.strength && <span>{m.strength}</span>}
                    </th>
                    {visibleColumns.map((section) => {
                      const items = m.instructions.filter(
                        (d) => d.section === section,
                      );
                      return (
                        <td key={section}>
                          {items.length
                            ? items.map((d, i) => (
                                <div className={styles.occurrence} key={i}>
                                  <span
                                    className={styles.paperBox}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {d.time && <strong>{d.time} </strong>}
                                    {d.quantity || d.text}
                                  </span>
                                </div>
                              ))
                            : "—"}
                        </td>
                      );
                    })}
                    <td>{m.foodLabel || "—"}</td>
                    <td>
                      {m.days
                        ? m.days + " " + label(m.days === "1" ? "day" : "days")
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {scheduled.some((m) => m.notes) && (
            <section className={styles.additional}>
              <h3>{label("notes")}</h3>
              {scheduled
                .filter((m) => m.notes)
                .map((m) => (
                  <p key={m.number}>
                    <strong>
                      {m.number} · {m.name}
                    </strong>{" "}
                    — {m.notes}
                  </p>
                ))}
            </section>
          )}
        </>
      )}
      {!!asNeeded.length && (
        <section className={styles.additional}>
          <h3>{label("prn")}</h3>
          {asNeeded.map((m) => (
            <div className={styles.prn} key={m.number}>
              <Marker number={m.number} language={language} />
              <strong>
                {m.name} {m.strength}
              </strong>
              {m.instructions
                .filter((d) => d.section === "prn")
                .map((d, i) => (
                  <p key={i}>{d.text}</p>
                ))}
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
