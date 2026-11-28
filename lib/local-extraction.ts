import {
  blankOccurrence,
  medicineSchema,
  validAmount,
  type Extraction,
  type Medicine,
  type Occurrence,
} from "./domain";
import { AppError } from "./errors";
import type { Language } from "./language";

type Kind =
  | "word"
  | "number"
  | "unit"
  | "strength"
  | "food"
  | "slot"
  | "clock"
  | "period"
  | "oClock"
  | "frequency"
  | "days"
  | "every"
  | "boundary"
  | "correct"
  | "filler"
  | "lead"
  | "unknown"
  | "conflict"
  | "prn";
type Token = { kind: Kind; value: string; start: number; end: number };
const phrases = new Map<string, { kind: Kind; value: string }>();

function register(kind: Kind, value: string, spellings: string) {
  for (const spelling of spellings.split("|"))
    phrases.set(spelling, { kind, value });
}
register("slot", "morning", "morning|mornings|subah|subha|savera|सुबह|सवेरे");
register(
  "slot",
  "afternoon",
  "afternoon|afternoons|noon|dopahar|dopaher|dophar|दोपहर",
);
register("slot", "evening", "evening|evenings|shaam|sham|शाम|संध्या");
register("slot", "night", "night|nightly|bedtime|raat|rat|रात");
register(
  "unit",
  "tablet",
  "tablet|tablets|tab|tabs|pill|pills|goli|goliyaan|goliyan|गोली|गोलियां|गोलियाँ|टैबलेट|टेबलेट",
);
register("unit", "capsule", "capsule|capsules|कैप्सूल");
register(
  "unit",
  "ml",
  "ml|milliliter|milliliters|millilitre|millilitres|मिलीलीटर|एमएल",
);
register("unit", "drop", "drop|drops|boond|boondein|बूंद|बूँद|बूँदें|बूंदें");
register(
  "strength",
  "strength",
  "mg|mcg|g|milligram|milligrams|microgram|micrograms|मिलीग्राम|एमजी|माइक्रोग्राम|ग्राम",
);
register(
  "food",
  "empty_stomach",
  "empty stomach|khali pet|khaali pet|खाली पेट",
);
register(
  "food",
  "before_food",
  "before food|before meal|before meals|before eating|khane se pehle|khaane se pehle|khane se pahle|खाने से पहले|भोजन से पहले",
);
register(
  "food",
  "after_food",
  "after food|after meal|after meals|after eating|khane ke baad|khaane ke baad|khana khane ke baad|खाने के बाद|भोजन के बाद",
);
register(
  "food",
  "with_food",
  "with food|with meals|khane ke saath|khane ke sath|खाने के साथ|भोजन के साथ",
);
register("days", "days", "day|days|din|दिन|दिनों");
register("period", "am", "am|a.m.");
register("period", "pm", "pm|p.m.");
register("oClock", "clock", "baje|bajey|बजे|o'clock");
register("boundary", "", "and|aur|और|phir|फिर|then");
register(
  "correct",
  "",
  "actually|sorry|correction|no|nahi|nahin|नहीं|नही|बल्कि",
);
register(
  "conflict",
  "",
  "doctor ne|डॉक्टर ने|डाक्टर ने|prescription says|prescription lists|prescription reads|instead of|के बदले",
);
register(
  "prn",
  "prn",
  "as needed|as required|if needed|zarurat par|zaroorat par|जरूरत पड़ने पर|ज़रूरत पड़ने पर|आवश्यकतानुसार|prn",
);
register("lead", "", "take|give|use|medicine|medication|please take|दवा|दवाई");
register("every", "", "every|each|har|हर");
register(
  "filler",
  "",
  "a|the|in|at|on|an|of|for|daily|each day|every day|to be taken|ko|ke liye|के लिए|को|mein|में|len|lena|lein|lijiye|dena|hai|है|हैं|लें|लेना|लीजिए|देना|रोज|रोज़|roz",
);
// These tokens name a symptom, person or unidentified item, not a package label.
register(
  "unknown",
  "",
  "some|something|this|that|my|his|her|it|i|we|he|she|patient|doctor|water|food|fever|pain|headache|breakfast|lunch|dinner|walk|exercise|drink|eat|rest|unknown|unnamed|which|what|meri|meri wali|wali|wala|waali|dusri|other|another|woh|wo|वह|वो|वाली|यह|मुझे|पानी|खाना|दर्द|बुखार|गोला",
);

const counts = [
  ["1", "one|ek|एक"],
  ["2", "two|do|दो"],
  ["3", "three|teen|tin|तीन"],
  ["4", "four|char|chaar|चार"],
  ["5", "five|panch|paanch|पांच|पाँच"],
  ["6", "six|chhe|छह"],
  ["7", "seven|saat|सात"],
  ["8", "eight|aath|आठ"],
  ["9", "nine|nau|नौ"],
  ["10", "ten|das|दस"],
  ["12", "twelve|barah|बारह"],
  ["14", "fourteen|chaudah|चौदह"],
  ["15", "fifteen|pandrah|पंद्रह"],
  ["30", "thirty|tees|तीस"],
  ["1/2", "half|aadha|aadhi|adha|adhi|आधा|आधी|½"],
  ["1/4", "quarter|चौथाई|¼"],
];
for (const [value, words] of counts) register("number", value, words);
for (const [value, english, roman, hindi, adverb] of [
  ["1", "one", "ek", "एक", "once"],
  ["2", "two", "do", "दो", "twice"],
  ["3", "three", "teen", "तीन", "thrice"],
]) {
  for (const count of [value, english]) {
    for (const term of ["time", "times"]) {
      register(
        "frequency",
        value,
        [
          `${count} ${term} daily`,
          `${count} ${term} a day`,
          `${count} ${term} per day`,
        ].join("|"),
      );
    }
  }
  register(
    "frequency",
    value,
    `${adverb} daily|${adverb} a day|${adverb} per day|${adverb} every day`,
  );
  for (const count of [value, roman, hindi]) {
    for (const prefix of [
      "din mein",
      "din me",
      "roz",
      "rozaana",
      "दिन में",
      "दिन मे",
      "रोज",
      "रोज़",
      "रोजाना",
      "रोज़ाना",
    ]) {
      for (const unit of ["baar", "bar", "बार"])
        register("frequency", value, `${prefix} ${count} ${unit}`);
    }
  }
}
const longestPhrase = Math.max(
  ...Array.from(phrases.keys(), (key) => key.split(" ").length),
);
const knownSingleNames = new Set([
  "dolo",
  "thyronorm",
  "telma",
  "डोलो",
  "थायरोनॉर्म",
  "टेल्मा",
  "paracetamol",
  "पैरासिटामोल",
  "shelcal",
  "शेलकाल",
  "pan",
  "पैन",
]);
const clarifyMessages = {
  en: "Part of these directions needs clarification. Put each medicine on a separate line with the package name and its directions.",
  hi: "निर्देश का एक हिस्सा स्पष्ट नहीं है। हर दवा का नाम और उसका निर्देश अलग पंक्ति में लिखें।",
  hinglish:
    "Kuch nirdesh saaf nahi hain. Har dawa ka naam aur uske nirdesh alag line mein likhein.",
};

function tokenize(source: string): Token[] {
  const raw: Token[] = [];
  const pattern =
    /[\p{Nd}]+(?:[:./][\p{Nd}]+)*|[½¼]|[ap]\.m\.|[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*|\n|[^\s]/giu;
  for (const match of source.matchAll(pattern)) {
    const value = match[0]
      .toLowerCase()
      .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966));
    const kind = /^[,.;।!?\n]$/.test(value)
      ? "boundary"
      : /^\d+:\d+$/.test(value)
        ? "clock"
        : /^\d/.test(value)
          ? "number"
          : "word";
    raw.push({
      kind,
      value,
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  const tokens: Token[] = [];
  for (let i = 0; i < raw.length; i++) {
    let next = raw[i];
    for (let n = Math.min(longestPhrase, raw.length - i); n > 0; n--) {
      const phrase = phrases.get(
        raw
          .slice(i, i + n)
          .map((t) => t.value)
          .join(" "),
      );
      if (!phrase) continue;
      next = { ...phrase, start: raw[i].start, end: raw[i + n - 1].end };
      i += n - 1;
      break;
    }
    tokens.push(next);
  }
  return tokens;
}
type ParsedHead = { name: string; rest: Token[] };
const isNameWord = (t?: Token) =>
  t?.kind === "word" && /^[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*$/u.test(t.value);

function head(
  source: string,
  part: Token[],
  followedByConflict: boolean,
): ParsedHead | null {
  let i = 0;
  while (part[i]?.kind === "lead") i++;
  const named = i > 0;
  // "Take one tablet of Zedara ..." carries a dose before its literal package name.
  let prefix: Token[] = [];
  // Timing-first clauses retain the literal name and the original source offsets.
  if (part[i]?.kind === "slot") {
    prefix.push(part[i++]);
    while (part[i]?.kind === "filler") i++;
  }
  if (
    part[i]?.kind === "number" &&
    part[i + 1]?.kind === "unit" &&
    source.slice(part[i + 2]?.start, part[i + 2]?.end).toLowerCase() === "of"
  ) {
    prefix = part.slice(i, i + 2);
    i += 3;
  }
  const start = i;
  while (isNameWord(part[i])) i++;
  if (i === start || i - start > 3) return null;
  const words = part.slice(start, i);
  if (
    words.some((w) =>
      /^(?:please|have|need|should|symptoms?|feel|feeling|was|is|are|wrong|avoid|stop|skip|don't|dont|never|न|मत|बंद)$/iu.test(
        w.value,
      ),
    )
  )
    return null;
  if (
    part[i]?.kind === "number" &&
    /^\d+$/.test(part[i].value) &&
    !["strength", "unit", "days", "period", "oClock"].includes(
      part[i + 1]?.kind,
    )
  )
    i++;
  const name = source.slice(part[start].start, part[i - 1].end);
  const rest = [...prefix, ...part.slice(i)];
  const hasDirection = rest.some((t) =>
    [
      "unit",
      "strength",
      "slot",
      "clock",
      "frequency",
      "days",
      "food",
      "prn",
    ].includes(t.kind),
  );
  const nameShape = words.every((w) =>
    /^[A-Z\u0900-\u097f]/u.test(source[w.start]),
  );
  if (
    !named &&
    !followedByConflict &&
    !knownSingleNames.has(words[0].value) &&
    !(
      hasDirection &&
      (nameShape ||
        (words.length === 1 &&
          rest.some((t) =>
            ["unit", "strength", "days", "frequency"].includes(t.kind),
          )))
    )
  )
    return null;
  return { name, rest };
}

type Events = {
  doses: Pick<Occurrence, "amount" | "unit">[];
  times: Pick<Occurrence, "when" | "time">[];
  foods: Medicine["food"][];
  days: string[];
  frequencies: number[];
  strengths: string[];
};
function readEvents(
  tokens: Token[],
  source: string,
  fail: () => never,
): Events {
  const e: Events = {
    doses: [],
    times: [],
    foods: [],
    days: [],
    frequencies: [],
    strengths: [],
  };
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i],
      n = tokens[i + 1];
    if (t.kind === "filler" || t.kind === "lead") continue;
    if (t.kind === "every") {
      if (n?.kind !== "slot") fail(); // "every two days" is an interval rather than a duration.
      continue;
    }
    if (t.kind === "number" && n?.kind === "strength") {
      e.strengths.push(source.slice(t.start, n.end));
      i++;
      continue;
    }
    if (
      t.kind === "number" &&
      n?.kind === "days" &&
      /^[1-9]\d{0,3}$/.test(t.value)
    ) {
      e.days.push(t.value);
      i++;
      continue;
    }
    // "half a tablet" is a literal quantity; a lone "a" never supplies a count.
    const unitIndex =
      t.kind === "number" &&
      source.slice(n?.start, n?.end).toLowerCase() === "a"
        ? i + 2
        : i + 1;
    const unit = tokens[unitIndex];
    if (t.kind === "number" && unit?.kind === "unit" && validAmount(t.value)) {
      e.doses.push({ amount: t.value, unit: unit.value as Occurrence["unit"] });
      i = unitIndex;
      continue;
    }
    if (
      t.kind === "clock" ||
      (t.kind === "number" && (n?.kind === "period" || n?.kind === "oClock"))
    ) {
      const [hour, minute = "00"] = t.value.split(":");
      let h = Number(hour);
      if (!/^\d{1,2}$/.test(hour) || !/^[0-5]\d$/.test(minute) || h > 23)
        fail();
      let period = n?.kind === "period" ? n.value : "";
      if (n?.kind === "oClock" || period) i++;
      if (!period && tokens[i + 1]?.kind === "period")
        period = tokens[++i].value;
      const preceding = e.times.at(-1);
      if (
        preceding &&
        ["morning", "afternoon", "night"].includes(preceding.when)
      ) {
        // The explicit period qualifies the following clock, e.g. "raat aath baje".
        const slot = preceding.when;
        if (
          period &&
          ((slot === "morning" && period === "pm") ||
            (slot === "afternoon" && period === "am"))
        )
          fail();
        if (period) {
          const hour24 = h % 12 + (period === "pm" ? 12 : 0);
          if ((slot === "night" && hour24 >= 6 && hour24 < 18) ||
              (slot === "afternoon" && (hour24 < 12 || hour24 >= 18))) fail();
        }
        e.times.pop();
        if (
          !period &&
          h >= 1 &&
          h <= 12 &&
          !(t.kind === "clock" && hour.startsWith("0"))
        ) {
          if (slot === "morning" && h < 12) period = "am";
          else if (
            (slot === "afternoon" && (h === 12 || h <= 5)) ||
            (slot === "night" && h >= 6 && h < 12)
          )
            period = "pm";
          else fail();
        } else if (
          !period &&
          ((slot === "morning" && h >= 12) ||
            (slot === "afternoon" && (h < 12 || h >= 18)) ||
            (slot === "night" && h >= 6 && h < 18))
        )
          fail();
      }
      if (period) {
        if (h < 1 || h > 12) fail();
        h = (h % 12) + (period === "pm" ? 12 : 0);
      }
      const unambiguous =
        !!period || h > 12 || (t.kind === "clock" && hour.length === 2);
      e.times.push({
        when: "clock",
        time: unambiguous ? String(h).padStart(2, "0") + ":" + minute : "",
      });
      continue;
    }
    switch (t.kind) {
      case "slot":
        e.times.push({ when: t.value as Occurrence["when"], time: "" });
        break;
      case "prn":
        e.times.push({ when: "prn", time: "" });
        break;
      case "frequency":
        e.frequencies.push(Number(t.value));
        break;
      case "food":
        e.foods.push(t.value as Medicine["food"]);
        break;
      case "unit":
        e.doses.push({ amount: "", unit: t.value as Occurrence["unit"] });
        break;
      default:
        fail();
    }
  }
  return e;
}

type Group = { name: string; parts: Token[][]; start: number; end: number };
function buildMedicine(
  g: Group,
  i: number,
  source: string,
  language: Language,
  fail: () => never,
) {
  const id = "medicine-" + (i + 1);
  const quote = source.slice(g.start, g.end);
  const row: Medicine = {
    id,
    name: g.name,
    strength: "",
    food: "",
    days: "",
    occurrences: [],
    condition: "",
    limit: "",
    notes: "",
    reason: "",
    matched: false,
  };
  const warnings: string[] = [],
    corrections: string[] = [];
  let frequency: number | undefined;
  let pendingCorrection = false;
  let identityConflict = !knownSingleNames.has(g.name.toLowerCase().split(/\s+/)[0]);
  if (identityConflict) warnings.push({
    en: "Unrecognized package name. Check its exact spelling on the prescription and package.",
    hi: "पैक का नाम अपरिचित है। पर्चे और पैक से सही नाम जाँचें।",
    hinglish: "Pack ka naam anjaan hai. Parchi aur pack se sahi naam jaanchein."
  }[language]);
  let doses: Occurrence[] = [];
  for (const part of g.parts) {
    if (part.some((t) => t.kind === "conflict")) {
      identityConflict = true;
      const alternative = part.slice(1);
      // Accept only a literal second package name, optionally followed by “likha hai”.
      const suffix = alternative.findIndex((t) => /^(likha|likhi|लिखा|लिखी)$/u.test(t.value));
      const name = suffix < 0 ? alternative : alternative.slice(0, suffix);
      const trailing = suffix < 0 ? [] : alternative.slice(suffix + 1);
      if (!name.length || name.length > 3 || trailing.some(t => !/^(hai|है)$/u.test(source.slice(t.start, t.end))) ||
          !name.every(t => isNameWord(t)) ||
          name.some(t => /^(stop|skip|unless|if|avoid|not|discontinue|बंद|मत)$/iu.test(t.value))) fail();
      warnings.push(
        {
          en: "Medicine identity conflict. Check the dispensed package and original prescription.",
          hi: "दवा के नाम में अंतर है। पर्ची और पैकेट देखकर सही नाम दर्ज करें।",
          hinglish:
            "Dawa ke naam mein farq hai. Parchi aur packet dekhkar sahi naam darj karein.",
        }[language],
      );
      continue;
    }
    const first = part[0];
    const correction: boolean = first?.kind === "correct" || pendingCorrection;
    const tail = first?.kind === "correct" ? part.slice(1) : part;
    if (!tail.length) {
      pendingCorrection = correction;
      continue;
    }
    pendingCorrection = false;
    const e = readEvents(tail, source, fail);
    let applied = false;
    function field<T extends string | number>(
      prior: T | undefined,
      values: T[],
      label: string,
    ) {
      if (!values.length) return prior;
      const last = values[0];
      if (values.some((v) => v !== last)) fail();
      if (prior && prior !== last) {
        if (!correction) fail();
        corrections.push(
          label + " corrected from " + prior + " to " + last + ".",
        );
        applied = true;
      }
      return last;
    }
    row.strength = field(row.strength, e.strengths, "Strength") || "";
    row.food = field(row.food, e.foods, "Food instruction") || "";
    row.days = field(row.days, e.days, "Duration in days") || "";
    frequency = field(frequency, e.frequencies, "Daily frequency");
    if (e.doses.length || e.times.length) {
      if (e.doses.length > 1 || e.times.length > 1) fail(); // Pair individual quantities with explicit clauses only.
      const qty = e.doses[0],
        when = e.times[0];
      const last = doses.at(-1);
      if (correction) {
        if (!last || (qty && !last.unit) || (when && !last.when)) fail();
        if (qty)
          corrections.push(
            "Dose corrected from " +
              last.amount +
              " " +
              last.unit +
              " to " +
              qty.amount +
              " " +
              qty.unit +
              ".",
          );
        if (when)
          corrections.push(
            "Timing corrected from " +
              (last.time || last.when) +
              " to " +
              (when.time || when.when) +
              ".",
          );
        Object.assign(last, qty, when);
        applied = true;
      } else if (
        last &&
        ((!last.when && when && !qty) || (!last.unit && qty && !when))
      ) {
        Object.assign(last, qty, when);
      } else {
        doses.push({ ...blankOccurrence(), ...qty, ...when });
      }
    }
    if (correction && !applied) fail();
  }
  if (pendingCorrection || doses.length > 12) fail();
  if (!doses.length) doses = [blankOccurrence()];
  if (frequency) {
    if (doses.length > frequency || doses.some((d) => d.when === "prn")) fail();
    const common =
      doses.length === 1 && !doses[0].when
        ? { amount: doses[0].amount, unit: doses[0].unit }
        : {};
    while (doses.length < frequency)
      doses.push({ ...blankOccurrence(), ...common });
    if (doses.some((d) => !d.when))
      warnings.push(
        {
          en: `Daily frequency: ${frequency}. Confirm the actual times against the prescription.`,
          hi: `दिन में ${frequency} बार। पर्ची से हर खुराक का समय जाँचें।`,
          hinglish: `Din mein ${frequency} baar. Parchi dekhkar har khurak ka samay jaanchein.`,
        }[language],
      );
  }
  row.occurrences = doses;
  return {
    row,
    evidence: {
      id,
      quote,
      warnings,
      corrections,
      identityConflict,
      ...(frequency ? { expectedFrequency: frequency } : {}),
    },
  };
}

/** Parses only source-supported package and instruction phrases. Unaccounted clauses stay in the draft transcript. */
export function extractLocal(
  transcript: string,
  language: Language = "en",
): Extraction {
  const groups: Group[] = [];
  const fail = (): never => {
    throw new AppError(422, "LOCAL_CLARIFY", clarifyMessages[language]);
  };
  const pieces: Token[][] = [];
  let piece: Token[] = [];
  for (const token of tokenize(transcript)) {
    if (
      token.kind === "boundary" ||
      (token.kind === "correct" && piece.length) ||
      (token.kind === "conflict" && piece.length)
    ) {
      if (piece.length) pieces.push(piece);
      piece = [];
    }
    if (token.kind !== "boundary") piece.push(token);
  }
  if (piece.length) pieces.push(piece);
  for (const [index, part] of pieces.entries()) {
    const h = head(
      transcript,
      part,
      pieces[index + 1]?.[0].kind === "conflict",
    );
    if (h) {
      groups.push({
        name: h.name,
        parts: [h.rest],
        start: part[0].start,
        end: part.at(-1)!.end,
      });
    } else if (groups.length) {
      const current = groups[groups.length - 1];
      current.parts.push(part);
      current.end = part.at(-1)!.end;
    } else {
      if (pieces.length === 1) return { mode: "local", rows: [], evidence: [] };
      fail();
    }
  }
  if (groups.length > 6) fail();
  const result = groups.map((g, i) =>
    buildMedicine(g, i, transcript, language, fail),
  );
  return {
    mode: "local",
    rows: result.map(({row}) => {
      const parsed = medicineSchema.safeParse(row);
      return parsed.success ? parsed.data : fail();
    }),
    evidence: result.map((r) => r.evidence),
  };
}
