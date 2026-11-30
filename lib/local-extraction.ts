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
  | "weeks"
  | "every"
  | "boundary"
  | "correct"
  | "filler"
  | "lead"
  | "unknown"
  | "conflict"
  | "prn"
  | "prnTrigger"
  | "symptom"
  | "mealFood";
type Token = { kind: Kind; value: string; start: number; end: number };
const phrases = new Map<string, { kind: Kind; value: string }>();

function register(kind: Kind, value: string, spellings: string) {
  for (const spelling of spellings.split("|"))
    phrases.set(spelling, { kind, value });
}
register(
  "slot",
  "morning",
  "morning|mornings|early morning|in the morning|in morning|subah|subha|savera|सुबह|सवेरे",
);
register(
  "slot",
  "afternoon",
  "afternoon|afternoons|at noon|in the afternoon|in afternoon|noon|dopahar|dopaher|dophar|दोपहर",
);
register(
  "slot",
  "evening",
  "evening|evenings|in the evening|in evening|at evening|shaam|sham|शाम|संध्या",
);
register(
  "slot",
  "night",
  "night|nightly|at night|in the night|in night|bedtime|at bedtime|before sleep|before sleeping|before going to sleep|before bed|hs|raat|rat|sone se pehle|soone se pehle|रात|सोने से पहले",
);
register(
  "unit",
  "tablet",
  "tablet|tablets|tab|tabs|pill|pills|goli|goliyaan|goliyan|गोली|गोलियां|गोलियाँ|टैबलेट|टेबलेट",
);
register("unit", "capsule", "capsule|capsules|cap|caps|कैप्सूल");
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
  "empty stomach|on empty stomach|on an empty stomach|khali pet|khaali pet|खाली पेट",
);
register(
  "food",
  "before_food",
  "before food|before meal|before meals|before eating|pre meal|pre-meal|khane se pehle|khaane se pehle|khane k pehle|khaane k pehle|khane se pahle|खाने से पहले|भोजन से पहले",
);
register(
  "food",
  "after_food",
  "after food|after meal|after meals|after eating|post meal|post-meal|khane ke baad|khaane ke baad|khane k baad|khaane k baad|khana khane ke baad|खाने के बाद|भोजन के बाद",
);
register(
  "food",
  "with_food",
  "with food|with meals|with meal|khane ke saath|khane ke sath|खाने के साथ|भोजन के साथ",
);
register("mealFood", "before_food:morning", "before breakfast|nashte se pehle|नाश्ते से पहले");
register("mealFood", "after_food:morning", "after breakfast|with breakfast|nashte ke baad|नाश्ते के बाद");
register("mealFood", "before_food:afternoon", "before lunch|dopahar ke khane se pehle");
register("mealFood", "after_food:afternoon", "after lunch|with lunch|dopahar ke khane ke baad");
register("mealFood", "before_food:night", "before dinner|raat ke khane se pehle");
register("mealFood", "after_food:night", "after dinner|with dinner|raat ke khane ke baad");
register("days", "days", "day|days|din|दिन|दिनों");
register("weeks", "weeks", "week|weeks|hafta|hafte|सप्ताह|हफ़्ता|हफ़्ते");
register("period", "am", "am|a.m.");
register("period", "pm", "pm|p.m.");
register("oClock", "clock", "baje|bajey|बजे|o'clock");
register("boundary", "", "and|aur|और|phir|फिर|then|also|plus|next|after that|firstly|secondly|thirdly");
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
  "as needed|as required|if needed|when needed|whenever needed|if required|when required|whenever required|sos|zarurat par|zaroorat par|zarurat hone par|zaroorat hone par|jab zarurat ho|jab zaroorat ho|जरूरत पड़ने पर|ज़रूरत पड़ने पर|ज़रूरत होने पर|जब ज़रूरत हो|आवश्यकतानुसार|prn",
);
register("prnTrigger", "", "whenever|when|if|jab|agar|जब|अगर");
register(
  "symptom",
  "",
  "fever|high fever|mild fever|viral fever|pain|body ache|bodyache|body pain|headache|throat pain|sore throat|throat irritation|stomach pain|stomachache|back pain|joint pain|cold|cough|cold and cough|runny nose|sneezing|acidity|gas|heartburn|nausea|vomiting|allergy|itching|diarrhea|loose motion|loose motions|constipation|indigestion|weakness|migraine|cramps|bukhar|bukhaar|tez bukhar|dard|sir dard|badan dard|pet dard|khansi|khaansi|zukam|zukaam|ulti|gas|jalan|बुखार|तेज बुखार|दर्द|सिरदर्द|बदन दर्द|पेट दर्द|खांसी|खाँसी|जुकाम|ज़ुकाम|एसिडिटी|उल्टी|एलर्जी",
);
register("lead", "", "take|give|use|medicine|medication|please take|syp|syrup|drp|rx|दवा|दवाई");
register("every", "", "every|each|har|हर");
register(
  "filler",
  "",
  "a|the|in|at|on|an|of|for|daily|per day|each day|every day|everyday|regular|regularly|only|just|please|as directed|to be taken|orally|by mouth|chewable|swallow|whole|cough syrup|dry syrup|syrup|suspension|solution|ointment|cream|gel|spray|inhaler|sachet|powder|around|about|approx|approximately|roughly|with water|with plain water|with warm water|with lukewarm water|warm water|lukewarm water|paani ke saath|pani ke saath|garam paani ke saath|gungune paani ke saath|पानी के साथ|गुनगुने पानी के साथ|with milk|doodh ke saath|दूध के साथ|ko|ke liye|के लिए|को|mein|में|len|lena|lein|lijiye|dena|hai|है|हैं|लें|लेना|लीजिए|देना|रोज|रोज़|roz",
);
// These tokens name a person or unidentified item, not a package label.
register(
  "unknown",
  "",
  "some|something|this|that|my|his|her|it|i|we|he|she|patient|doctor|water|food|breakfast|lunch|dinner|walk|exercise|drink|eat|rest|unknown|unnamed|which|what|meri|meri wali|wali|wala|waali|dusri|other|another|woh|wo|वह|वो|वाली|यह|मुझे|पानी|खाना|गोला",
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
register("frequency", "1", "od");
register("frequency", "2", "bd|bid|twice|two times|2 times");
register("frequency", "3", "tds|tid|thrice|three times|3 times");
register("frequency", "4", "qid|4 times daily|4 times a day|4 times per day|four times daily|four times a day|four times per day");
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
    const kind =
      /^[,;।!?\n:|…•‣◦▪→➜&+/]$/.test(value) ||
      (value === "." &&
        !/^(?:tab|cap|syp|drp|approx|no|dr|pt|sr|jr)$/i.test(
          raw.at(-1)?.value || "",
        ))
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
  const markBoundary = (idx: number) => {
    raw[idx] = { ...raw[idx], kind: "boundary", value: "\n" };
  };
  for (let i = 0; i < raw.length; i++) {
    const atBoundary = i === 0 || raw[i - 1].kind === "boundary";
    if (
      ["-", "–", "—"].includes(raw[i].value) &&
      !atBoundary &&
      raw[i].start > raw[i - 1].end &&
      (!raw[i + 1] || raw[i + 1].start > raw[i].end) &&
      !(
        raw[i - 1].kind === "number" &&
        raw[i + 1]?.kind === "number" &&
        !(Number(raw[i - 1].value) >= 15 && Number(raw[i + 1].value) < 15)
      )
    ) {
      markBoundary(i);
      continue;
    }
    if (
      raw[i].value === "(" &&
      raw[i + 1]?.kind === "number" &&
      /^\d{1,2}$/.test(raw[i + 1].value) &&
      raw[i + 2]?.value === ")" &&
      raw[i + 3] &&
      raw[i + 3].kind !== "boundary" &&
      raw[i + 3].kind !== "number"
    ) {
      markBoundary(i);
      markBoundary(i + 1);
      markBoundary(i + 2);
      i += 2;
      continue;
    }
    if (/^(?:point|item|step)$/i.test(raw[i].value) || (atBoundary && /^(?:number|no|medicine)$/i.test(raw[i].value))) {
      let n = i + 1;
      if (raw[n]?.value === ".") n++;
      const numTok = raw[n];
      const numVal =
        numTok &&
        (/^\d{1,2}$/.test(numTok.value) ||
          /^(?:one|two|three|four|five|six|ek|do|teen|char|panch|chhe)$/i.test(
            numTok.value,
          ));
      const nextPunct = raw[n + 1];
      const hasPunct =
        !!nextPunct &&
        ([".", ")", ":", "-", "–", "—"].includes(nextPunct.value) ||
          nextPunct.kind === "boundary");
      if (numVal && (raw[i].value !== "medicine" || hasPunct)) {
        const endMark =
          nextPunct && [".", ")", ":", "-", "–", "—"].includes(nextPunct.value)
            ? n + 1
            : n;
        for (let k = i; k <= endMark; k++) markBoundary(k);
        i = endMark;
        continue;
      }
    }
    if (!atBoundary) {
      if (/^[()[\]"“”‘’]$/.test(raw[i].value))
        raw[i] = { ...raw[i], kind: "filler", value: "" };
      continue;
    }
    if (["-", "–", "—", "*", "•", "‣", "◦", "▪", "→", "➜"].includes(raw[i].value)) {
      markBoundary(i);
    } else if (
      raw[i].kind === "number" &&
      /^\d{1,2}$/.test(raw[i].value) &&
      (raw[i + 1]?.value === "." ||
        raw[i + 1]?.value === ")" ||
        raw[i + 1]?.value === ":") &&
      raw[i + 1].start === raw[i].end &&
      raw[i + 2] &&
      raw[i + 2].kind !== "boundary" &&
      raw[i + 2].kind !== "number"
    ) {
      markBoundary(i);
      markBoundary(i + 1);
    } else if (
      /^(?:first|second|third|fourth|fifth|sixth|pehla|pahla|doosra|dusra|teesra|tisra)$/i.test(
        raw[i].value,
      ) &&
      raw[i + 1] &&
      (raw[i + 1].kind === "boundary" ||
        (raw[i + 1].kind === "word" &&
          !/^(?:dose|time|day|meal|week|tablet|capsule|drop)/i.test(
            raw[i + 1].value,
          )))
    ) {
      markBoundary(i);
    } else if (/^[()[\]"“”‘’]$/.test(raw[i].value)) {
      raw[i] = { ...raw[i], kind: "filler", value: "" };
    }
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
  let prefixForm: Token | undefined;
  while (
    part[i]?.kind === "lead" ||
    (part[i]?.kind === "unit" &&
      ((part[i + 1]?.value === "." && isNameWord(part[i + 2])) ||
        (i === 0 && isNameWord(part[i + 1])))) ||
    (part[i]?.value === "." && i > 0)
  ) {
    const val = part[i]?.value;
    if (part[i]?.kind === "unit")
      prefixForm = { ...part[i] };
    else if (["syp", "syrup"].includes(val))
      prefixForm = { ...part[i], kind: "unit", value: "ml" };
    else if (val === "drp")
      prefixForm = { ...part[i], kind: "unit", value: "drop" };
    i++;
  }
  const named = i > 0;
  // "Take one tablet of Zedara ..." carries a dose before its literal package name.
  let prefix: Token[] = prefixForm ? [prefixForm] : [];
  // Timing-first clauses retain the literal name and the original source offsets.
  if (part[i]?.kind === "slot") {
    prefix.push(part[i++]);
    while (part[i]?.kind === "filler") i++;
  }
  if (part[i]?.kind === "number" && part[i + 1]?.kind === "unit") {
    if (
      source.slice(part[i + 2]?.start, part[i + 2]?.end).toLowerCase() === "of"
    ) {
      prefix = part.slice(i, i + 2);
      i += 3;
    } else if (isNameWord(part[i + 2])) {
      prefix = part.slice(i, i + 2);
      i += 2;
    }
  }
  const start = i;
  while (isNameWord(part[i])) i++;
  if (i === start || i - start > 3) return null;
  const words = part.slice(start, i);
  if (
    words.some((w) =>
      /^(?:please|have|need|should|symptoms?|feel|feeling|was|is|are|wrong|avoid|stop|skip|don't|dont|never|want|drink|eat|न|मत|बंद)$/iu.test(
        w.value,
      ),
    )
  )
    return null;
  const isProductNumber = (idx: number) => {
    const tok = part[idx],
      next = part[idx + 1];
    if (
      tok?.kind !== "number" ||
      !/^\d+$/.test(source.slice(tok.start, tok.end))
    )
      return false;
    if (["strength", "days", "period", "oClock"].includes(next?.kind))
      return false;
    if (next?.kind === "word" && /^(?:to|or|ya|-|–|\/)$/i.test(next.value))
      return false;
    if (next?.kind === "unit")
      return next.value !== "ml" && Number(tok.value) >= 15;
    return true;
  };
  let hasProductNumber = false;
  if (
    part[i]?.value === "-" &&
    part[i].start === part[i - 1].end &&
    part[i + 1]?.start === part[i].end &&
    isProductNumber(i + 1)
  ) {
    i += 2;
    hasProductNumber = true;
  } else if (isProductNumber(i)) {
    i++;
    hasProductNumber = true;
  }
  if (hasProductNumber) while (isNameWord(part[i]) && i - start < 4) i++;
  const name = source.slice(part[start].start, part[i - 1].end);
  const rest = [
    ...(prefixForm && !part.slice(i).some((t) => t.kind === "unit")
      ? [prefixForm]
      : []),
    ...prefix.filter((t) => t !== prefixForm),
    ...part.slice(i),
  ];
  const hasDirection = rest.some((t) =>
    [
      "unit",
      "strength",
      "slot",
      "clock",
      "frequency",
      "days",
      "weeks",
      "food",
      "mealFood",
      "prn",
      "prnTrigger",
    ].includes(t.kind),
  );
  if (!named && !followedByConflict && !knownSingleNames.has(words[0].value) && !hasDirection)
    return null;
  return { name, rest };
}

type Events = {
  doses: Pick<Occurrence, "amount" | "unit">[];
  times: Pick<Occurrence, "when" | "time">[];
  triplet?: Occurrence[];
  foods: Medicine["food"][];
  days: string[];
  frequencies: number[];
  strengths: string[];
  conditions: string[];
  notes: string[];
};
const tripletSlots: Occurrence["when"][] = ["morning", "afternoon", "night"];
const isTripletNum = (v?: string) => !!v && /^(?:0|1|2|1\/2)$/.test(v);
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
    conditions: [],
    notes: [],
  };
  const unsafeWords =
    /^(?:skip|avoid|stop|discontinue|except|unless|don't|dont|never|not|alternate|weekly|dizzy|rash|bleeding|pregnant|swelling|allergic|band|mat|बंद|मत)$/iu;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i],
      n = tokens[i + 1];
    if (
      t.kind === "word" &&
      (unsafeWords.test(t.value) ||
        (t.value === "other" && tokens[i - 1]?.kind === "every"))
    )
      fail();
    let tripletVals: string[] | undefined;
    if (
      t.kind === "number" &&
      /^(?:0|1|2)\/(?:0|1|2)\/(?:0|1|2)$/.test(t.value)
    ) {
      tripletVals = t.value.split("/");
    } else if (
      t.kind === "number" &&
      isTripletNum(t.value) &&
      n?.value === "-" &&
      tokens[i + 2]?.kind === "number" &&
      isTripletNum(tokens[i + 2].value) &&
      tokens[i + 3]?.value === "-" &&
      tokens[i + 4]?.kind === "number" &&
      isTripletNum(tokens[i + 4].value) &&
      tokens[i + 5]?.value !== "-"
    ) {
      tripletVals = [t.value, tokens[i + 2].value, tokens[i + 4].value];
      i += 4;
    }
    if (tripletVals) {
      if (e.triplet || tripletVals.every((v) => v === "0")) fail();
      e.triplet = tripletVals.flatMap((val, idx) =>
        val === "0"
          ? []
          : [{ when: tripletSlots[idx], time: "", amount: val, unit: "" }],
      );
      continue;
    }
    if (
      t.kind === "number" &&
      n?.kind === "word" &&
      /^(?:to|or|ya|-|–)$/i.test(n.value) &&
      tokens[i + 2]?.kind === "number"
    )
      fail();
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
    if (
      t.kind === "number" &&
      n?.kind === "weeks" &&
      /^[1-9]\d{0,2}$/.test(t.value)
    ) {
      e.days.push(String(Number(t.value) * 7));
      i++;
      continue;
    }
    if (
      source.slice(t.start, t.end).toLowerCase() === "a" &&
      n?.kind === "weeks"
    ) {
      e.days.push("7");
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
        ["morning", "afternoon", "evening", "night"].includes(preceding.when)
      ) {
        // The explicit period qualifies the following clock, e.g. "raat aath baje" or "shaam 7 baje".
        const slot = preceding.when;
        if (
          period &&
          (((slot === "morning") && period === "pm") ||
            ((slot === "afternoon" || slot === "evening") && period === "am"))
        )
          fail();
        if (period) {
          const hour24 = h % 12 + (period === "pm" ? 12 : 0);
          if ((slot === "night" && hour24 >= 6 && hour24 < 18) ||
              (slot === "afternoon" && (hour24 < 12 || hour24 >= 18)) ||
              (slot === "evening" && (hour24 < 16 || hour24 >= 23))) fail();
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
            (slot === "evening" && h >= 4 && h <= 10) ||
            (slot === "night" && h >= 6 && h < 12)
          )
            period = "pm";
          else fail();
        } else if (
          !period &&
          ((slot === "morning" && h >= 12) ||
            (slot === "afternoon" && (h < 12 || h >= 18)) ||
            (slot === "evening" && (h < 16 || h >= 23)) ||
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
    if (
      t.kind === "number" &&
      validAmount(t.value) &&
      (!n ||
        [
          "filler",
          "slot",
          "food",
          "mealFood",
          "frequency",
          "prn",
          "prnTrigger",
          "lead",
        ].includes(n.kind))
    ) {
      if (e.doses.length === 1 && !e.doses[0].amount && e.doses[0].unit) {
        e.doses[0] = { amount: t.value, unit: e.doses[0].unit };
      } else {
        e.doses.push({ amount: t.value, unit: "" });
      }
      continue;
    }
    switch (t.kind) {
      case "slot":
        e.times.push({ when: t.value as Occurrence["when"], time: "" });
        break;
      case "prn":
      case "prnTrigger": {
        const unsafe =
          /^(stop|skip|avoid|discontinue|dizzy|rash|bleeding|pregnant|swelling|allergic|not|never|dont|don't|band|mat)$/iu;
        const stopAt = new Set([
          "food",
          "mealFood",
          "slot",
          "clock",
          "days",
          "weeks",
          "frequency",
          "strength",
          "unit",
          "number",
        ]);
        let symIdx = -1;
        const condTokens: Token[] = [];
        for (let k = i + 1; k < Math.min(tokens.length, i + 7); k++) {
          const cand = tokens[k];
          if (cand.kind === "word" && unsafe.test(cand.value)) fail();
          if (stopAt.has(cand.kind)) break;
          if (cand.kind === "symptom") {
            symIdx = k;
            break;
          }
          if (
            cand.kind === "word" &&
            !/^(there|there's|is|are|was|you|have|has|having|get|gets|feel|feeling|any|some|only|just|for|of|in|on|with|mein|ho|hota|hai|hone|par|ke|liye|to)$/iu.test(
              cand.value,
            )
          ) {
            condTokens.push(cand);
          } else if (cand.kind === "word" || cand.kind === "filler") {
            if (condTokens.length) break;
          } else {
            break;
          }
        }
        if (t.kind === "prnTrigger" && symIdx < 0 && !condTokens.length) fail();
        e.times.push({ when: "prn", time: "" });
        if (symIdx >= 0) {
          e.conditions.push(source.slice(tokens[symIdx].start, tokens[symIdx].end));
          i = symIdx;
        } else if (condTokens.length) {
          e.conditions.push(
            source.slice(condTokens[0].start, condTokens.at(-1)!.end),
          );
          i = tokens.indexOf(condTokens.at(-1)!, i + 1);
        }
        break;
      }
      case "mealFood": {
        const [foodVal, slotVal] = t.value.split(":") as [
          Medicine["food"],
          Occurrence["when"],
        ];
        e.foods.push(foodVal);
        if (
          !e.times.some((tm) => tm.when === slotVal) &&
          !tokens.slice(i + 1).some((later) => later.kind === "slot")
        ) {
          e.times.push({ when: slotVal, time: "" });
        }
        break;
      }
      case "symptom": {
        const prev = tokens[i - 1];
        if (prev?.kind !== "filler") fail();
        e.notes.push(source.slice(prev.start, t.end));
        break;
      }
      case "frequency":
        e.frequencies.push(Number(t.value));
        break;
      case "food":
        e.foods.push(t.value as Medicine["food"]);
        break;
      case "unit":
        if (
          e.doses.length === 1 &&
          !e.doses[0].unit &&
          e.doses[0].amount
        ) {
          e.doses[0] = {
            amount: e.doses[0].amount,
            unit: t.value as Occurrence["unit"],
          };
        } else {
          e.doses.push({ amount: "", unit: t.value as Occurrence["unit"] });
        }
        break;
      default: {
        // Keep harmless natural descriptors (e.g. "for throat infection", "before sleep") if this clause has real structure and no unsafe terms.
        if (
          (t.kind === "word" || t.kind === "unknown") &&
          tokens.some((tok) =>
            [
              "unit",
              "strength",
              "slot",
              "clock",
              "frequency",
              "days",
              "weeks",
              "food",
              "mealFood",
              "prn",
              "prnTrigger",
            ].includes(tok.kind),
          )
        ) {
          const prev = tokens[i - 1];
          if (
            prev?.kind === "filler" &&
            /^(for|ke liye|के लिए)$/i.test(source.slice(prev.start, prev.end))
          ) {
            const phrase = [source.slice(prev.start, t.end)];
            while (
              i + 1 < tokens.length &&
              (tokens[i + 1].kind === "word" || tokens[i + 1].kind === "symptom") &&
              !unsafeWords.test(tokens[i + 1].value)
            ) {
              i++;
              phrase.push(source.slice(tokens[i].start, tokens[i].end));
            }
            e.notes.push(phrase.join(" "));
          }
          break;
        }
        fail();
      }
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
  let defaultUnit: Occurrence["unit"] = "";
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
    row.condition = field(row.condition, e.conditions, "As-needed condition") || "";
    if (e.notes.length)
      row.notes = [row.notes, ...e.notes].filter(Boolean).join("; ").slice(0, 240);
    frequency = field(frequency, e.frequencies, "Daily frequency");
    if (e.triplet?.length) {
      if (correction || e.times.length) fail();
      let sharedUnit: Occurrence["unit"] = "";
      if (e.doses.length === 1 && !e.doses[0].amount && e.doses[0].unit) {
        sharedUnit = e.doses[0].unit;
      } else if (e.doses.length) {
        fail();
      }
      if (!sharedUnit && doses.length === 1 && !doses[0].amount && !doses[0].when && doses[0].unit) {
        defaultUnit = doses.pop()!.unit;
      }
      for (const item of e.triplet) {
        doses.push({ ...item, unit: sharedUnit || item.unit || defaultUnit });
      }
      continue;
    }
    if (e.doses.length || e.times.length) {
      if (e.doses.length > 1 || e.times.length > 1) fail(); // Pair individual quantities with explicit clauses only.
      const qty = e.doses[0],
        when = e.times[0];
      if (doses.length === 1 && !doses[0].when && !doses[0].amount && doses[0].unit) {
        defaultUnit = doses.pop()!.unit;
      }
      const last = doses.at(-1);
      if (correction) {
        if (!last || (qty && !last.unit && !last.amount) || (when && !last.when)) fail();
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
        ((!last.when && when && !qty) || (!last.unit && !last.amount && qty && !when))
      ) {
        Object.assign(last, qty, when);
        if (!last.unit && defaultUnit) last.unit = defaultUnit;
      } else {
        doses.push({
          ...blankOccurrence(),
          ...(defaultUnit ? { unit: defaultUnit } : {}),
          ...qty,
          ...(qty && !qty.unit && defaultUnit ? { unit: defaultUnit } : {}),
          ...when,
        });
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
  const hasClinicalSignal = (toks?: Token[]) =>
    !!toks?.some((t) =>
      [
        "unit",
        "strength",
        "slot",
        "clock",
        "frequency",
        "days",
        "weeks",
        "food",
        "mealFood",
        "prn",
        "prnTrigger",
        "conflict",
      ].includes(t.kind),
    );
  for (const [index, part] of pieces.entries()) {
    const nextPart = pieces[index + 1];
    const followedByDirections =
      nextPart?.[0]?.kind === "conflict" ||
      (!!nextPart && !head(transcript, nextPart, false) && hasClinicalSignal(nextPart));
    const h = head(transcript, part, followedByDirections);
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
