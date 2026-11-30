"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { Check, Clock3, HandHeart, Moon, Phone, RotateCcw, Sun, Sunrise, Sunset } from "lucide-react";
import { markers, timingLabel, type Card, type Section } from "@/lib/domain";
import { htmlLanguage, languageOf } from "@/lib/language";
import { calendarWeeks, trackerRows, type TrackingPeriod } from "@/lib/course-calendar";
import { localDate } from "@/lib/tracking";
import { inferPackageForm, type PackageForm } from "./PackageFormVisual";
import { patientCopy } from "./patient-copy";
import { Marker } from "./PatientCard";
import styles from "./Planner.module.css";

const slotIcons = {
  morning: Sunrise,
  afternoon: Sun,
  evening: Sunset,
  night: Moon,
  clock: Clock3,
  prn: HandHeart,
};
const formKeys: Record<
  PackageForm,
  "tabletStrip" | "capsuleStrip" | "syrupBottle" | "dropperBottle"
> = {
  tablet: "tabletStrip",
  capsule: "capsuleStrip",
  ml: "syrupBottle",
  drop: "dropperBottle",
};

export function MedicinePlanner({
  card,
  reference,
  start,
  period,
}: {
  card: Card;
  reference: string;
  start: string;
  period: TrackingPeriod;
}) {
  const language = languageOf(card.locale);
  const label = (key: Parameters<typeof patientCopy>[1]) =>
    patientCopy(language, key);
  const storageKey = `khurak.tracker.${reference}`;
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [todayIso, setTodayIso] = useState("");
  const [slotFilter, setSlotFilter] = useState<"all" | Section>("all");
  const [weekFilter, setWeekFilter] = useState<"all" | number>("all");

  useEffect(() => {
    setTodayIso(localDate(new Date()));
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setChecks(JSON.parse(saved) as Record<string, boolean>);
    } catch {
      /* Local storage is optional. */
    }
  }, [storageKey]);

  function saveChecks(next: Record<string, boolean>) {
    setChecks(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* Local storage is optional. */
    }
  }

  function toggleCell(key: string) {
    const next = { ...checks };
    if (next[key]) delete next[key];
    else next[key] = true;
    saveChecks(next);
  }

  const locale = language === "hi" ? "hi-IN" : "en-IN";
  const formatDate = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const formatDay = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    timeZone: "UTC",
  });
  const { timed, unspecified, asNeeded } = trackerRows(card.medicines);
  const weeks = timed.length ? calendarWeeks(start, period) : [[]];
  const presentSlots = Array.from(new Set(timed.map((r) => r.dose.section)));

  const activeKeys: string[] = [];
  const todayKeys: string[] = [];
  for (const dates of weeks) {
    if (!dates.length) continue;
    for (const [i, { medicine: m, dose, days }] of timed.entries()) {
      for (const d of dates) {
        if (d.day <= days) {
          const key = `${d.date}:${m.number}:${dose.section}:${dose.time || i}`;
          activeKeys.push(key);
          if (todayIso && d.date === todayIso) todayKeys.push(key);
        }
      }
    }
  }
  const totalBoxes = activeKeys.length;
  const checkedBoxes = activeKeys.filter((k) => checks[k]).length;

  const additional = [
    { title: label("durationUnknown"), rows: unspecified },
    { title: label("prn"), rows: asNeeded },
  ];

  return (
    <article
      className={styles.planner}
      data-print-surface="tracker"
      lang={htmlLanguage(language)}
    >
      {timed.length > 0 && (
        <div className={styles.controls}>
          <div className={styles.controlTop}>
            <div className={styles.progressStat}>
              <strong>
                {label("checkedCount")}: {checkedBoxes} / {totalBoxes}
              </strong>
              <div
                className={styles.progressBar}
                role="progressbar"
                aria-valuenow={checkedBoxes}
                aria-valuemin={0}
                aria-valuemax={Math.max(1, totalBoxes)}
              >
                <div
                  className={styles.progressFill}
                  style={{
                    width: `${totalBoxes ? Math.round((checkedBoxes / totalBoxes) * 100) : 0}%`,
                  }}
                />
              </div>
              <small>
                ({weeks.length} {label("weeksSummary")})
              </small>
            </div>
            <div className={styles.controlActions}>
              {todayKeys.length > 0 && (
                <button
                  type="button"
                  className={styles.pill}
                  onClick={() => {
                    const next = { ...checks };
                    for (const k of todayKeys) next[k] = true;
                    saveChecks(next);
                  }}
                >
                  <Check size={14} aria-hidden="true" /> {label("markTodayDone")}
                </button>
              )}
              {checkedBoxes > 0 && (
                <button
                  type="button"
                  className={styles.pill}
                  onClick={() => saveChecks({})}
                >
                  <RotateCcw size={14} aria-hidden="true" /> {label("clearMarks")}
                </button>
              )}
            </div>
          </div>
          {presentSlots.length > 1 && (
            <div className={styles.pillRow} role="group" aria-label={label("daily")}>
              <button
                type="button"
                className={styles.pill}
                aria-pressed={slotFilter === "all"}
                onClick={() => setSlotFilter("all")}
              >
                {label("allSlots")}
              </button>
              {presentSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  className={styles.pill}
                  aria-pressed={slotFilter === slot}
                  onClick={() => setSlotFilter(slot)}
                >
                  {timingLabel(slot, language)}
                </button>
              ))}
            </div>
          )}
          {weeks.length > 1 && (
            <div className={styles.pillRow} role="group" aria-label={label("week")}>
              <button
                type="button"
                className={styles.pill}
                aria-pressed={weekFilter === "all"}
                onClick={() => setWeekFilter("all")}
              >
                {label("allWeeks")}
              </button>
              {weeks.map((_, w) => (
                <button
                  key={w}
                  type="button"
                  className={styles.pill}
                  aria-pressed={weekFilter === w}
                  onClick={() => setWeekFilter(w)}
                >
                  {label("week")} {w + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {weeks.map((dates, week) => (
        <section
          key={week}
          className={styles.week}
          data-week={week + 1}
          data-screen-hidden={
            weekFilter !== "all" && weekFilter !== week ? "true" : undefined
          }
        >
          <header className={styles.head}>
            <div>
              <p className={styles.brand}>Khurak</p>
              <h2>{label("planner")}</h2>
            </div>
            <div className={styles.ref}>
              <span>{label("cardRef")}</span>
              <strong>{reference}</strong>
            </div>
          </header>
          {dates.length > 0 && (
            <>
              <div className={styles.range}>
                <h3>
                  {label("week")} {week + 1} · {formatDate.format(dates[0].timestamp)} –{" "}
                  {formatDate.format(dates[dates.length - 1].timestamp)}
                </h3>
                <small>
                  {label("startDate")} · {formatDate.format(weeks[0][0].timestamp)}
                </small>
              </div>
              <p className={styles.paper}>{label("paper")}</p>
              <p className={styles.legend}>{label("printLegend")}</p>
              <div
                className={styles.scroll}
                role="region"
                aria-label={label("daily")}
                tabIndex={0}
              >
                <table
                  aria-label={
                    label("daily") + " · " + label("week") + " " + (week + 1)
                  }
                >
                  <colgroup>
                    <col className={styles.medicineColumn} />
                    <col span={dates.length} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col">{label("medicineSlot")}</th>
                      {dates.map((d) => {
                        const isToday = Boolean(todayIso && d.date === todayIso);
                        return (
                          <th
                            key={d.date}
                            scope="col"
                            data-today={isToday ? "true" : undefined}
                          >
                            <time dateTime={d.date}>
                              {formatDay.format(d.timestamp)}
                            </time>
                            <small>
                              {isToday
                                ? label("todayBadge")
                                : weekday.format(d.timestamp)}
                            </small>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {timed.map(({ medicine: m, dose, days }, i) => {
                      const Icon = slotIcons[dose.section];
                      const activeCount = dates.filter((d) => d.day <= days).length;
                      const formLabel = label(formKeys[inferPackageForm(m)]);
                      const accent =
                        markers[Math.max(0, Math.min(markers.length - 1, m.number - 1))][3];
                      return (
                        <tr
                          key={i}
                          data-screen-dim={
                            slotFilter !== "all" && dose.section !== slotFilter
                              ? "true"
                              : undefined
                          }
                          style={{ "--row-accent": accent } as CSSProperties}
                        >
                          <th scope="row">
                            <span className={styles.identity}>
                              <Marker number={m.number} language={language} />
                              <strong>
                                {m.name} {m.strength}
                              </strong>
                            </span>
                            <span className={styles.slot}>
                              <Icon size={14} aria-hidden="true" />{" "}
                              {dose.time || timingLabel(dose.section, language)} ·{" "}
                              {dose.quantity || dose.text}
                            </span>
                            <small className={styles.meta}>
                              {[
                                formLabel,
                                m.foodLabel,
                                days + " " + label(days === 1 ? "day" : "days"),
                                activeCount ? `${activeCount}/${dates.length}` : "",
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </small>
                          </th>
                          {dates.map((d) => {
                            const active = d.day <= days;
                            const isToday = Boolean(todayIso && d.date === todayIso);
                            const cellKey = `${d.date}:${m.number}:${dose.section}:${dose.time || i}`;
                            const checked = Boolean(checks[cellKey]);
                            return (
                              <td
                                key={d.date}
                                data-active={active}
                                data-today={isToday ? "true" : undefined}
                                aria-label={
                                  active ? label("paperBox") : label("inactive")
                                }
                              >
                                {active ? (
                                  <button
                                    type="button"
                                    role="checkbox"
                                    aria-checked={checked}
                                    aria-label={`${m.name} · ${d.date} · ${dose.time || timingLabel(dose.section, language)}`}
                                    className={styles.boxButton}
                                    onClick={() => toggleCell(cellKey)}
                                  >
                                    <span
                                      className={styles.paperBox}
                                      data-checked={checked ? "true" : undefined}
                                      aria-hidden="true"
                                    >
                                      {checked && <Check size={14} strokeWidth={2.8} />}
                                    </span>
                                  </button>
                                ) : (
                                  <span aria-hidden="true">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {card.medicines.some((m) => m.notes) && (
                <div className={styles.additional}>
                  <h3>{label("notes")}</h3>
                  {card.medicines
                    .filter((m) => m.notes)
                    .map((m) => (
                      <p key={m.number}>
                        <b>
                          {m.number} · {m.name}
                        </b>{" "}
                        — {m.notes}
                      </p>
                    ))}
                </div>
              )}
            </>
          )}
          {week === 0 &&
            additional
              .filter((group) => group.rows.length)
              .map((group) => (
                <section key={group.title} className={styles.additional}>
                  <h3>{group.title}</h3>
                  {group.rows.map(({ medicine: m, dose }, i) => (
                    <div key={i} className={styles.direction}>
                      <Marker number={m.number} language={language} />
                      <strong>
                        {m.name} {m.strength}
                      </strong>
                      <p>
                        {dose.section === "prn"
                          ? dose.text
                          : (dose.time || timingLabel(dose.section, language)) +
                            " · " +
                            dose.text}
                      </p>
                    </div>
                  ))}
                </section>
              ))}
          <footer className={styles.weekFoot}>
            <div className={styles.notesLine}>{label("printNotesLine")}</div>
            {card.pharmacistPhone && (
              <div className={styles.phoneFoot}>
                <Phone size={14} aria-hidden="true" />
                <span>{card.pharmacistPhone}</span>
              </div>
            )}
          </footer>
        </section>
      ))}
    </article>
  );
}
