import type { PatientItem, PatientMedicine } from "./domain";

export const trackingPeriods = [3, 5, 7, 14, 30] as const;
export type TrackingPeriod = (typeof trackingPeriods)[number];
const dayMs = 86_400_000;

// A treatment date is a calendar label. UTC arithmetic keeps DST and the
// browser's offset from moving the printed column into another day.
export function courseCalendarDay(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return NaN;
  const at = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(at) && new Date(at).toISOString().slice(0, 10) === value
    ? at / dayMs
    : NaN;
}

export function isCourseDate(value: string): boolean {
  return Number.isFinite(courseCalendarDay(value));
}

export function calendarWeeks(start: string, period: TrackingPeriod) {
  const first = courseCalendarDay(start);
  if (!Number.isFinite(first)) return [];
  const weeks: { day: number; date: string; timestamp: number }[][] = [];
  for (let offset = 0; offset < period; offset++) {
    if (offset % 7 === 0) weeks.push([]);
    const timestamp = (first + offset) * dayMs;
    weeks[weeks.length - 1].push({
      day: offset + 1,
      date: new Date(timestamp).toISOString().split("T")[0],
      timestamp,
    });
  }
  return weeks;
}

export function trackerRows(medicines: PatientMedicine[]) {
  const timed: { medicine: PatientMedicine; dose: PatientItem; days: number }[] = [];
  const unspecified: { medicine: PatientMedicine; dose: PatientItem }[] = [];
  const asNeeded: { medicine: PatientMedicine; dose: PatientItem }[] = [];
  for (const medicine of medicines) {
    const days = Number(medicine.days);
    for (const dose of medicine.instructions) {
      if (dose.section === "prn") asNeeded.push({ medicine, dose });
      else if (Number.isInteger(days) && days > 0) timed.push({ medicine, dose, days });
      else unspecified.push({ medicine, dose });
    }
  }
  return { timed, unspecified, asNeeded };
}
