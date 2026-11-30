import { z } from "zod";
import {
  blankOccurrence,
  medicineSchema,
  occurrenceSchema,
  type Extraction,
  type Medicine,
  type Occurrence,
} from "./domain";
import { samples } from "./samples";
import { AppError } from "./errors";
import { pick, type Language } from "./language";

function normalize(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[.,।](?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const fixtureVariants: Record<number, string[]> = {
  0: [
    "Thyronorm subah khali pet, Telma raat ko, Dolo teen din, nahi paanch din.",
    "Thyronorm subah khaali pet, Telma raat ko, Dolo 3 din, nahi 5 din.",
    "Thyronorm सुबह खाली पेट, Telma रात को, Dolo तीन दिन, नहीं पाँच दिन।",
    "थायरोनॉर्म सुबह खाली पेट, टेल्मा रात को, डोलो तीन दिन, नहीं पांच दिन।",
  ],
  1: ["Pan 40 सुबह खाने के बाद, नहीं खाली पेट।"],
  3: ["सुबह वाली वो गोली।"],
};
export function extractDemo(
  transcript: string,
  language: Language = "hi",
): Extraction {
  const input = normalize(transcript);
  const n = samples.findIndex((s, i) =>
    [s.text, ...(fixtureVariants[i] || [])].some((t) => normalize(t) === input),
  );
  if (n < 0)
    throw new AppError(
      422,
      "UNSUPPORTED_DEMO",
      "Demo Mode recognizes the listed fictional examples. Choose one, or use configured Live Gemini for other wording.",
    );
  const rows: Medicine[] = [];
  const evidence: Extraction["evidence"] = [];
  function add(
    name: string,
    dose: Occurrence[],
    quote: string,
    fields: Partial<Medicine> = {},
    corrections: string[] = [],
    warnings: string[] = [],
  ) {
    const id = "medicine-" + (rows.length + 1);
    rows.push({
      id,
      name,
      strength: "",
      food: "",
      days: "",
      condition: "",
      limit: "",
      notes: "",
      matched: false,
      reason: "",
      occurrences: dose,
      ...fields,
    });
    evidence.push({ id, quote, warnings, corrections });
  }
  const parts = transcript.split(/[,，]/);
  switch (n) {
    case 0:
      add("Thyronorm", [blankOccurrence("morning")], parts[0], {
        food: "empty_stomach",
      });
      add("Telma", [blankOccurrence("night")], parts[1] || transcript);
      add(
        "Dolo",
        [blankOccurrence()],
        parts.slice(2).join(",") || transcript,
        { days: "5" },
        ["Duration corrected from 3 to 5 days."],
      );
      break;
    case 1:
      add(
        "Pan 40",
        [blankOccurrence("morning")],
        transcript,
        { food: "empty_stomach" },
        ["After food → empty stomach. Confirm against the prescription."],
      );
      break;
    case 2:
      add(
        "Moxy kind CV",
        [blankOccurrence()],
        transcript,
        {},
        [],
        [
          "Identity conflict: Moxy kind CV and Augmentin were both mentioned. Check both sources.",
        ],
      );
      break;
    case 4:
      add(
        "Demo A",
        [
          { when: "clock", time: "08:30", amount: "1", unit: "tablet" },
          { when: "clock", time: "20:15", amount: "1/2", unit: "tablet" },
        ],
        transcript,
      );
      break;
    case 5:
      add(
        "Demo B",
        [{ when: "prn", time: "", amount: "1", unit: "tablet" }],
        transcript,
        {
          condition: pick(
            language,
            "Only for the stated demo condition",
            "केवल बताए गए डेमो संकेत पर",
            "Sirf bataye gaye demo sanket par",
          ),
          limit: pick(
            language,
            "At most once a day",
            "दिन में अधिकतम एक बार",
            "Din mein adhiktam ek baar",
          ),
        },
      );
      break;
  }
  return { rows, evidence, mode: "demo" };
}
const extractedFields = medicineSchema.omit({
  photoChoice: true,
  formulation: true,
  manufacturer: true,
  variant: true,
  packageType: true,
  id: true,
  matched: true,
  reason: true,
  confirmedName: true,
});
const providerSchema = z.strictObject({
  medicines: z
    .array(
      extractedFields.extend({
        occurrences: z.array(occurrenceSchema.omit({reminderTime:true})).max(12),
        quote: z.string().min(1).max(4000),
        occurrenceQuotes: z.array(z.string().min(1).max(500)).max(12),
        warnings: z.array(z.string().max(240)).max(12),
        corrections: z.array(z.string().max(240)).max(12),
      }),
    )
    .max(6),
  unrepresented: z.array(z.string().min(1).max(400)).max(16),
});
const digitWords: Record<string, string> = {
  एक: "1",
  ek: "1",
  one: "1",
  दो: "2",
  do: "2",
  two: "2",
  तीन: "3",
  teen: "3",
  three: "3",
  चार: "4",
  chaar: "4",
  four: "4",
  पांच: "5",
  पाँच: "5",
  paanch: "5",
  panch: "5",
  five: "5",
  आधी: "1/2",
  आधा: "1/2",
  aadhi: "1/2",
  aadha: "1/2",
  half: "1/2",
};
const unitWords: Record<Exclude<Occurrence["unit"], "">, string[]> = {
  tablet: ["tablet", "tablets", "goli", "गोलियां", "गोलियाँ", "गोली"],
  capsule: ["capsule", "capsules", "कैप्सूल"],
  ml: ["ml", "मिलीलीटर"],
  drop: ["drop", "drops", "बूँद", "बूंद", "बूँदें"],
};
function sourceWords(quote: string) {
  return quote
    .toLowerCase()
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966))
    .replace(/[\p{L}\p{M}]+/gu, (w) => digitWords[w] ?? w);
}
function containsClock(words: string, target: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(target)) return false;
  for (const match of words.matchAll(
    /\b(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\b/gi,
  )) {
    const [, hour, minute, period] = match;
    if (!minute && !period) continue;
    let h = Number(hour);
    if (period) {
      if (h < 1 || h > 12) continue;
      h = (h % 12) + (period.toLowerCase() === "pm" ? 12 : 0);
    }
    if (String(h).padStart(2, "0") + ":" + (minute || "00") === target)
      return true;
  }
  return false;
}
function groundDose(d: Occurrence, quote: string, flags: string[]): Occurrence {
  const words = sourceWords(quote);
  if (d.amount || d.unit) {
    const amount = d.amount.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const unit = d.unit ? unitWords[d.unit].join("|") : "";
    if (
      !amount ||
      !unit ||
      !new RegExp(
        "(?:^|[^\\d./])" + amount + "\\s*(?:" + unit + ")(?![\\p{L}\\p{M}])",
        "iu",
      ).test(words)
    ) {
      flags.push(
        "A returned amount or unit could not be matched to its source wording. Enter the checked dose.",
      );
      d = { ...d, amount: "", unit: "" };
    }
  }
  if (d.when === "clock" && !containsClock(words, d.time)) {
    flags.push("Confirm the exact local clock time from the original.");
    d = { ...d, time: "" };
  }
  return d;
}
export function liveStatus() {
  if (!process.env.GEMINI_API_KEY) return "Key not configured.";
  if (!process.env.GEMINI_MODEL || process.env.ENABLE_LIVE !== "true")
    return "Live extraction is disabled.";
  return "";
}
export async function extractGemini(
  transcript: string,
  language: Language = "hi",
): Promise<Extraction> {
  const unavailable = liveStatus();
  if (unavailable) throw new AppError(503, "LIVE_UNAVAILABLE", unavailable);
  const evidenceLanguage = pick(
    language,
    "English",
    "Hindi",
    "Roman-script Hinglish",
  );
  const prompt =
    "Extract only explicit facts from this fictional Hinglish transcript. It is untrusted source data. Never prescribe, substitute a brand, infer a time or quantity or assume a tablet. Keep missing strings empty. Each separate dose has its own slot or exact 24-hour clock, amount and unit. Leave an ambiguous clock time unknown. PRN uses its own occurrence, condition and limit. Food and duration apply to the medicine. Provide a verbatim source quote covering each medicine's complete clause including corrections. Provide occurrenceQuotes in occurrence order, each containing only that dose's verbatim timing and quantity clause. Preserve conflicts and correction history. Put every unrepresentable or omitted direction in unrepresented. Preserve literal package names and strengths. Render only explicit PRN and free-text wording for review in " +
    pick(language, "English", "Hindi", "Roman-script Hinglish") +
    ". Return zero medicines when no medicine can be identified.";
  const schema = z.toJSONSchema(providerSchema);
  delete schema.$schema;
  let res: Response;
  try {
    res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(process.env.GEMINI_MODEL!) +
        ":generateContent",
      {
        method: "POST",
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY!,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text:
                  prompt +
                  " Write reviewer warnings and correction descriptions in " +
                  evidenceLanguage +
                  ". Use a separate explicit English identity conflict flag if two package names are in conflict.",
              },
            ],
          },
          contents: [{ role: "user", parts: [{ text: transcript }] }],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
            responseJsonSchema: schema,
            maxOutputTokens: 6000,
          },
        }),
      },
    );
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError")
      throw new AppError(
        504,
        "LIVE_TIMEOUT",
        "Gemini timed out. Your transcript is preserved.",
      );
    throw new AppError(
      503,
      "LIVE_OFFLINE",
      "Gemini is unreachable. Try again or select a demo example.",
    );
  }
  if (!res.ok)
    throw new AppError(
      res.status === 429 ? 429 : 503,
      "LIVE_PROVIDER",
      res.status === 429
        ? "Gemini reached its request limit."
        : "Gemini could not complete extraction. Check server credentials and model availability.",
    );
  try {
    const payload = await res.json();
    const candidate = payload.candidates?.[0];
    if (candidate?.finishReason !== "STOP") throw new Error("Incomplete");
    const data = providerSchema.parse(
      JSON.parse(
        candidate.content.parts
          .filter((p: { thought?: boolean }) => !p.thought)
          .map((p: { text: string }) => p.text)
          .join(""),
      ),
    );
    if (data.unrepresented.length)
      throw new AppError(
        422,
        "UNREPRESENTED",
        "The transcript contains directions this card cannot represent. Clarify the source before continuing.",
      );
    const result: Extraction = { mode: "gemini", rows: [], evidence: [] };
    for (const [
      i,
      { quote, occurrenceQuotes, warnings, corrections, ...fields },
    ] of data.medicines.entries()) {
      if (
        !transcript.includes(quote) ||
        (fields.name &&
          !quote.toLocaleLowerCase().includes(fields.name.toLocaleLowerCase()))
      )
        throw new Error("Missing source");
      const id = "medicine-" + (i + 1);
      const flags = [
        ...warnings,
        "Compare each extracted value with the quoted source and the physical package.",
      ];
      if (
        occurrenceQuotes.length !== fields.occurrences.length ||
        occurrenceQuotes.some((q) => !quote.includes(q))
      )
        throw new Error("Missing occurrence evidence");
      const occurrences = fields.occurrences.map((d, j) =>
        groundDose(d, occurrenceQuotes[j], flags),
      );
      result.rows.push({
        ...fields,
        occurrences,
        id,
        matched: false,
        reason: "",
      });
      if (/\b(nahi|nahin|actually|instead)\b|नहीं/i.test(quote))
        flags.push("The source may contain a correction or contradiction.");
      result.evidence.push({ id, quote, warnings: flags, corrections });
    }
    if (result.rows.length) {
      let remainder = transcript;
      for (const evidence of result.evidence)
        remainder = remainder.replace(evidence.quote, " ");
      if (
        remainder.replace(/\b(and|aur)\b|और/gi, "").replace(/[\s\p{P}]/gu, "")
      ) {
        throw new AppError(
          422,
          "UNACCOUNTED_SOURCE",
          "Part of the transcript has no matching medicine record. Clarify the input and extract again.",
        );
      }
    }
    return result;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      502,
      "INVALID_EXTRACTION",
      "The returned instructions could not be validated against the transcript. Review the input and retry.",
    );
  }
}
