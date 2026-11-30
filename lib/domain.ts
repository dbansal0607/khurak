import {isCourseDate} from "./course-calendar";
import { z } from "zod";
import { pick, type Language } from "./language";
import { packageIdentity } from "./package-identity";
import { normalizePhone } from "./sharing";

export const WEEK = 7 * 24 * 60 * 60 * 1000;
export const slots = ["morning", "afternoon", "evening", "night"] as const;
export const units = ["tablet", "capsule", "ml", "drop"] as const;
export const foods = [
  "",
  "empty_stomach",
  "before_food",
  "with_food",
  "after_food",
] as const;
export const clockPattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const markers = [
  ["Circle", "गोला", "●", "#00786d"],
  ["Triangle", "त्रिकोण", "▲", "#a8492d"],
  ["Square", "वर्ग", "■", "#525da3"],
  ["Diamond", "हीरा", "◆", "#834573"],
  ["Star", "तारा", "★", "#866013"],
  ["Hexagon", "षट्कोण", "⬢", "#27648a"],
] as const;
const romanShapes = ["Gola", "Trikon", "Varg", "Heera", "Taara", "Shatkon"];
export function shapeLabel(number: number, language: Language) {
  const [english, hindi] = markers[number - 1];
  return pick(language, english, hindi, romanShapes[number - 1]);
}
export const sectionTitles = {
  morning: "सुबह",
  afternoon: "दोपहर",
  evening: "शाम",
  night: "रात",
  clock: "तय समय पर",
  prn: "ज़रूरत पड़ने पर",
};
const hindiUnits = {
  tablet: "गोली",
  capsule: "कैप्सूल",
  ml: "मिलीलीटर",
  drop: "बूँद",
};
const hindiFoods = {
  "": "",
  empty_stomach: "खाली पेट",
  before_food: "खाने से पहले",
  with_food: "खाने के साथ",
  after_food: "खाने के बाद",
};
const small = z.string().trim().max(160);
export const occurrenceSchema = z.strictObject({
  reminderTime: z.string().regex(clockPattern).optional(),
  when: z.enum(["", ...slots, "clock", "prn"]),
  time: z.string().max(5),
  amount: z.string().trim().max(12),
  unit: z.enum(["", ...units]),
});
export const medicineSchema = z.strictObject({
  id: z.string().min(1).max(80),
  name: small,
  strength: small,
  occurrences: z.array(occurrenceSchema).max(12),
  food: z.enum(foods),
  days: z.string().max(4),
  condition: small,
  limit: small,
  notes: z.string().trim().max(240),
  matched: z.boolean(),
  reason: z.string().trim().max(240),
  confirmedName: small.optional(),
  formulation: small.optional(),
  manufacturer: small.optional(),
  variant: small.optional(),
  packageType: small.optional(),
  photoChoice: z
    .strictObject({
      kind: z.enum(["actual", "reference"]),
      id: z.string().min(1).max(160),
    })
    .optional(),
});
export const reviewSchema = z.strictObject({
  courseStart: z.string().refine(isCourseDate).optional(),
  rows: z.array(medicineSchema).max(6),
  pharmacistPhone: z.string().max(32),
  sharePhone: z.boolean(),
});
export type Occurrence = z.infer<typeof occurrenceSchema>;
export type Medicine = z.infer<typeof medicineSchema>;
export type Review = z.infer<typeof reviewSchema>;
export type Mode = "demo" | "local" | "gemini";
export type Evidence = {
  id: string;
  quote: string;
  warnings: string[];
  corrections: string[];
  expectedFrequency?: number;
  identityConflict?: boolean;
};
export type Extraction = { rows: Medicine[]; evidence: Evidence[]; mode: Mode };
export type Issue = { id: string; message: string };
export type Section = keyof typeof sectionTitles;
export type PatientItem = {
  reminderTime?: string;
  section: Section;
  time: string;
  text: string;
  quantity?: string;
  amount?: string;
  unit?: Occurrence["unit"];
  condition?: string;
  limit?: string;
};
export type PatientMedicine = {
  number: number;
  name: string;
  strength: string;
  instructions: PatientItem[];
  photo?: {
    kind: "reference" | "actual";
    src: string;
    credit: string;
    sourceUrl?: string;
    license?: string;
    licenseUrl?: string;
  };
  food?: Medicine["food"];
  formulation?: string;
  foodLabel?: string;
  notes?: string;
  days?: string;
};
export type Card = {
  courseStart?: string;
  projectionVersion?: 2;
  medicines: PatientMedicine[];
  mode: Mode;
  pharmacistPhone: string;
  locale: Language | "hi-IN";
  createdAt?: number;
  expiresAt: number;
};
export type Draft = {
  interfaceLanguage?: Language;
  speechLanguage?: Language;
  language?: Language;
  id: string;
  state: "DRAFT" | "NEEDS_REVIEW" | "VERIFIED" | "PUBLISHED";
  revision: number;
  transcript: string;
  extraction: Extraction | null;
  review: Review | null;
  expiresAt: number;
  verified: Card | null;
  cardToken: string | null;
};
export function blankOccurrence(when: Occurrence["when"] = ""): Occurrence {
  return { when, time: "", amount: "", unit: "" };
}
export function validAmount(value: string) {
  if (!/^(?:\d{1,3}(?:\.\d{1,3})?|\d{1,2}\/[1-9]\d?)$/.test(value))
    return false;
  return Number(value.split("/")[0]) > 0;
}
function clinicalFields(row: Medicine) {
  // The schema orders both the extracted object and the review received over HTTP.
  const { matched, reason, confirmedName, photoChoice, ...fields } =
    medicineSchema.parse(row);
  return JSON.stringify({...fields,occurrences:fields.occurrences.map(({reminderTime,...dose})=>dose)});
}
export function issuesFor(extracted: Extraction, review: Review): Issue[] {
  const issues: Issue[] = [];
  const add = (id: string, message: string) => issues.push({ id, message });
  if (!extracted.rows.length)
    add(
      "source",
      "No medicine identified. Return to BOLO and clarify the transcript.",
    );
  if (
    review.rows.length !== extracted.rows.length ||
    review.rows.some((r, i) => r.id !== extracted.rows[i]?.id)
  ) {
    add("source", "Medicine identities or order changed. Extract again.");
    return issues;
  }
  for (const [i, row] of review.rows.entries()) {
    const flag = (message: string) => add(row.id, message);
    if (!row.name.trim()) flag("Confirm the medicine name on the package.");
    if (!row.matched)
      flag("Confirm the package, source directions and patient wording.");
    if (!row.occurrences.length)
      flag("Add a scheduled dose or an as-needed dose.");
    if (row.days && !/^[1-9]\d{0,3}$/.test(row.days))
      flag("Duration must be a positive whole number of days.");
    const seen = new Set<string>();
    for (const [index, dose] of row.occurrences.entries()) {
      const prefix = "Dose " + (index + 1) + " · ";
      if (dose.reminderTime && (dose.when === 'clock' || dose.when === 'prn' || !dose.when)) flag(prefix + 'choose a named period for a separate reminder time.');
      if (!dose.when)
        flag(prefix + "choose a time of day, exact time or as-needed.");
      if (!validAmount(dose.amount) || !dose.unit)
        flag(prefix + "enter the amount and unit from the prescription.");
      if (dose.when === "clock" && !clockPattern.test(dose.time))
        flag(prefix + "enter a valid 24-hour local time.");
      if (dose.when !== "clock" && dose.time)
        flag(prefix + "a clock value requires Exact time.");
      const key = dose.when === "clock" ? dose.time : dose.when;
      if (key && seen.has(key))
        flag(
          prefix +
            "the same time appears twice. Reconcile it against the prescription.",
        );
      seen.add(key);
    }
    if (seen.has("prn")) {
      if (row.occurrences.length !== 1 || !row.condition || !row.limit)
        flag(
          "As-needed use requires a separate schedule, condition and limit.",
        );
    } else if (row.condition || row.limit)
      flag("Remove as-needed details or select an as-needed schedule.");
    const evidence = extracted.evidence[i];
    if (
      evidence.expectedFrequency &&
      (row.occurrences.length !== evidence.expectedFrequency || seen.has("prn"))
    )
      flag(
        "Match the number of scheduled doses to the stated daily frequency.",
      );
    if (
      hasIdentityConflict(evidence) &&
      row.confirmedName?.trim() !== row.name.trim()
    ) {
      flag(
        "Resolve the identity conflict by entering the package name checked against the prescription.",
      );
    }
    if (
      (clinicalFields(row) !== clinicalFields(extracted.rows[i]) ||
        evidence.warnings.length ||
        evidence.corrections.length) &&
      !row.reason.trim()
    ) {
      flag("Record what you confirmed or corrected against the source.");
    }
  }
  if (review.sharePhone && !normalizePhone(review.pharmacistPhone))
    add("phone", "Enter a valid international pharmacist phone number.");
  return issues;
}
export function hasIdentityConflict(evidence: Evidence) {
  return (
    evidence.identityConflict === true ||
    evidence.warnings.some((w) =>
      /identity|substitut|brand conflict|mismatch/i.test(w),
    ) ||
    /doctor ne.+likha|डॉक्टर ने.+लिख/i.test(evidence.quote)
  );
}
export function timingLabel(section: Section, language: Language) {
  const en = {
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    night: "Night",
    clock: "At the scheduled time",
    prn: "As needed",
  };
  const roman = {
    morning: "Subah",
    afternoon: "Dopahar",
    evening: "Shaam",
    night: "Raat",
    clock: "Tay samay par",
    prn: "Zaroorat par",
  };
  return pick(language, en[section], sectionTitles[section], roman[section]);
}
const romanUnits = {
  tablet: "goli",
  capsule: "capsule",
  ml: "ml",
  drop: "boond",
};
const englishFoods = {
  "": "",
  empty_stomach: "On an empty stomach",
  before_food: "Before food",
  with_food: "With food",
  after_food: "After food",
};
const romanFoods = {
  "": "",
  empty_stomach: "Khaali pet",
  before_food: "Khaane se pehle",
  with_food: "Khaane ke saath",
  after_food: "Khaane ke baad",
};
export function formatQuantity(
  amount: string,
  unit: Occurrence["unit"],
  language: Language,
) {
  if (!amount || !unit) return "";
  return (
    amount +
    " " +
    pick(
      language,
      unit === "ml" || amount === "1" || amount.includes("/")
        ? unit
        : unit + "s",
      hindiUnits[unit],
      romanUnits[unit],
    )
  );
}
export function foodText(food: Medicine["food"], language: Language) {
  return pick(
    language,
    englishFoods[food],
    hindiFoods[food],
    romanFoods[food],
  );
}
export function localizeCard(card: Card, language: Language): Card {
  if (card.locale === language) return card;
  return {
    ...card,
    locale: language,
    medicines: card.medicines.map((m) => {
      const foodLabel = m.food !== undefined ? foodText(m.food, language) : m.foodLabel;
      return {
        ...m,
        ...(foodLabel !== undefined ? { foodLabel } : {}),
        instructions: m.instructions.map((d) => {
          const quantity =
            d.amount && d.unit
              ? formatQuantity(d.amount, d.unit, language)
              : d.quantity;
          if (!d.amount && !d.unit && m.food === undefined) {
            return { ...d, ...(quantity !== undefined ? { quantity } : {}) };
          }
          const details = [
            quantity,
            foodLabel,
            m.days
              ? m.days +
                " " +
                pick(language, m.days === "1" ? "day" : "days", "दिन", "din")
              : "",
            d.section === "prn" ? d.condition : "",
            d.section === "prn" ? d.limit : "",
            m.notes,
          ];
          return {
            ...d,
            ...(quantity !== undefined ? { quantity } : {}),
            text:
              details.filter(Boolean).join(language === "hi" ? "। " : ". ") ||
              d.text,
          };
        }),
      };
    }),
  };
}
export function makeCard(
  review: Review,
  mode: Mode,
  expiresAt: number,
  language: Language = "hi",
): Card {
  return {
    ...(review.courseStart ? {courseStart:review.courseStart} : {}),
    projectionVersion: 2,
    locale: language,
    mode,
    expiresAt,
    pharmacistPhone: review.sharePhone
      ? normalizePhone(review.pharmacistPhone) || ""
      : "",
    medicines: review.rows.map((r, i) => {
      const form = packageIdentity(r).formulation;
      return {
        number: i + 1,
        name: r.name,
        strength: r.strength,
        days: r.days,
        ...(r.food ? { food: r.food } : {}),
        ...(form ? { formulation: form } : {}),
        foodLabel: foodText(r.food, language),
        notes: r.notes,
        instructions: r.occurrences
          .filter((d) => d.when)
          .map((d) => {
            const section = d.when as Section;
            const quantity = formatQuantity(d.amount, d.unit, language);
            const details = [
              quantity,
              foodText(r.food, language),
              r.days
                ? r.days +
                  " " +
                  pick(language, r.days === "1" ? "day" : "days", "दिन", "din")
                : "",
              section === "prn" ? r.condition : "",
              section === "prn" ? r.limit : "",
              r.notes,
            ];
            return {
              section,
              ...(d.reminderTime ? { reminderTime: d.reminderTime } : {}),
              quantity,
              ...(d.amount ? { amount: d.amount } : {}),
              ...(d.unit ? { unit: d.unit } : {}),
              ...(section === "prn" && r.condition ? { condition: r.condition } : {}),
              ...(section === "prn" && r.limit ? { limit: r.limit } : {}),
              time: section === "clock" ? d.time : "",
              text: details.filter(Boolean).join(language === "hi" ? "। " : ". "),
            };
          }),
      };
    }),
  };
}
export function entriesFor(card: Card, section: Section) {
  const entries = card.medicines.flatMap((m) =>
    m.instructions
      .filter((d) => d.section === section)
      .map((d) => ({ medicine: m, dose: d })),
  );
  if (section === "clock")
    entries.sort((a, b) => a.dose.time.localeCompare(b.dose.time));
  return entries;
}
export function spokenLine(
  m: PatientMedicine,
  d: PatientItem,
  language: Language = "hi",
) {
  return [
    timingLabel(d.section, language),
    d.time ? d.time + pick(language, "", " बजे", " baje") : "",
    pick(language, "Medicine number ", "दवा नंबर ", "Dawai number ") + m.number,
    shapeLabel(m.number, language),
    m.name,
    m.strength,
    d.text,
  ]
    .filter(Boolean)
    .join(language === "hi" ? "। " : ". ");
}
