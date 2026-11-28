import test from "node:test";
import assert from "node:assert/strict";
import { extractDemo, extractGemini } from "../lib/extraction";
import { samples } from "../lib/samples";
import {
  entriesFor,
  issuesFor,
  makeCard,
  reviewSchema,
  shareUrl,
  spokenLine,
  validAmount,
  type Extraction,
  type Review,
} from "../lib/domain";

function review(result: Extraction): Review {
  return {
    rows: structuredClone(result.rows),
    sharePhone: false,
    pharmacistPhone: "",
  };
}
test("a matched, unchanged fixture passes after HTTP schema parsing reorders JSON keys", () => {
  const extraction=extractDemo(samples[4].text);
  const checked=review(extraction);
  checked.rows[0].matched=true;
  assert.deepEqual(issuesFor(extraction,reviewSchema.parse(checked)),[]);
});
test("A preserves the correction, missing timing and all three missing quantities", () => {
  const e = extractDemo(samples[0].text);
  assert.equal(e.rows[0].food, "empty_stomach");
  assert.deepEqual(
    e.rows.map((m) => m.occurrences[0].when),
    ["morning", "night", ""],
  );
  assert.equal(e.rows[2].days, "5");
  assert.match(e.evidence[2].corrections[0], /3 to 5/);
  assert.equal(
    issuesFor(e, review(e)).filter((i) => i.message.includes("amount and unit"))
      .length,
    3,
  );
});
test("B keeps the corrected food wording and leaves strength and quantity unstated", () => {
  const e = extractDemo(samples[1].text);
  assert.equal(e.rows[0].name, "Pan 40");
  assert.equal(e.rows[0].strength, "");
  assert.equal(e.rows[0].food, "empty_stomach");
  assert.equal(e.rows[0].occurrences[0].amount, "");
  assert.ok(e.evidence[0].corrections.length);
});
test("C needs an explicit name reconciliation in addition to a matched checkbox", () => {
  const e = extractDemo(samples[2].text),
    r = review(e);
  Object.assign(r.rows[0], {
    matched: true,
    reason: "Checked original fictional script",
    occurrences: [{ when: "night", time: "", amount: "1", unit: "tablet" }],
  });
  assert.ok(
    issuesFor(e, r).some((i) => i.message.includes("identity conflict")),
  );
  r.rows[0].confirmedName = r.rows[0].name;
  assert.deepEqual(issuesFor(e, r), []);
});
test("D and unsupported near matches cannot fabricate records", () => {
  const e = extractDemo(samples[3].text);
  assert.deepEqual(e.rows, []);
  assert.ok(issuesFor(e, review(e)).length);
  assert.throws(() => extractDemo(samples[0].text + " extra medicine"));
  assert.throws(() => extractDemo(samples[4].text.replace("08:30", "08:31")));
});
test("each occurrence retains its clock and dose through patient text and audio", () => {
  const e = extractDemo(samples[4].text),
    r = review(e);
  r.rows[0].matched = true;
  assert.deepEqual(issuesFor(e, r), []);
  const card = makeCard(r, "demo", 1000);
  assert.equal(card.medicines.length, 1);
  const lines = entriesFor(card, "clock").map(({ medicine, dose }) =>
    spokenLine(medicine, dose),
  );
  assert.match(lines[0], /08:30.*1 गोली/);
  assert.match(lines[1], /20:15.*1\/2 गोली/);
  assert.ok(lines.every((l) => l.includes("दवा नंबर 1")));
  r.rows[0].occurrences[1].when = "night";
  r.rows[0].occurrences[1].time = "";
  assert.equal(
    makeCard(r, "demo", 1000).medicines[0].instructions[1].section,
    "night",
  );
});
test("midnight is valid, invalid clocks, duplicate times and bad fractions block verification", () => {
  const e = extractDemo(samples[4].text),
    r = review(e);
  const m = r.rows[0];
  m.matched = true;
  m.reason = "Matched fictional source";
  m.occurrences[0].time = "00:00";
  assert.deepEqual(issuesFor(e, r), []);
  m.occurrences[1].time = "00:00";
  assert.ok(issuesFor(e, r).some((i) => i.message.includes("twice")));
  m.occurrences[1].time = "24:00";
  assert.ok(issuesFor(e, r).some((i) => i.message.includes("24-hour")));
  for (const s of ["0", "1/0", "-1", "half", "0.000"])
    assert.equal(validAmount(s), false);
});
test("as-needed condition and limit are required and stay out of daily sections", () => {
  const e = extractDemo(samples[5].text),
    r = review(e);
  r.rows[0].matched = true;
  assert.deepEqual(issuesFor(e, r), []);
  const card = makeCard(r, "demo", 0);
  assert.equal(entriesFor(card, "prn").length, 1);
  assert.equal(entriesFor(card, "morning").length, 0);
  r.rows[0].limit = "";
  assert.ok(
    issuesFor(e, r).some((i) => i.message.includes("condition and limit")),
  );
});
test("WhatsApp URL encodes the public link once and supports a blank recipient", () => {
  const link = "https://khurak.example/c/ABC_123";
  const output = new URL(shareUrl(link, "+919999999999"));
  assert.equal(output.pathname, "/919999999999");
  assert.ok(output.searchParams.get("text")?.endsWith(link));
  assert.equal(new URL(shareUrl(link)).pathname, "/");
  assert.equal(shareUrl(link, "abc"), "");
});
test("Gemini key, refusal, invalid schema, ungrounded source, rate limit and timeout", async (t) => {
  const old = {
    key: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL,
    enabled: process.env.ENABLE_LIVE,
  };
  t.after(() => {
    for (const [key, value] of Object.entries({
      GEMINI_API_KEY: old.key,
      GEMINI_MODEL: old.model,
      ENABLE_LIVE: old.enabled,
    })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  delete process.env.GEMINI_API_KEY;
  await assert.rejects(extractGemini("fictional input"), /Key not configured/);
  process.env.GEMINI_API_KEY = "test-only";
  process.env.GEMINI_MODEL = "fixture";
  process.env.ENABLE_LIVE = "true";
  const mock = t.mock.method(globalThis, "fetch");
  mock.mock.mockImplementation(async () => new Response("", { status: 429 }));
  await assert.rejects(extractGemini("fictional input"), /limit/);
  mock.mock.mockImplementation(async () => {
    throw new DOMException("timed out", "TimeoutError");
  });
  await assert.rejects(extractGemini("fictional input"), /timed out/);
  const fixture = extractDemo(samples[4].text);
  const { id, matched, reason, ...fields } = fixture.rows[0];
  const good = {
    medicines: [
      {
        ...fields,
        quote: samples[4].text,
        occurrenceQuotes: ["ek goli 08:30 par", "aadhi goli 20:15 par"],
        warnings: [],
        corrections: [],
      },
    ],
    unrepresented: [],
  };
  const response = (obj: unknown, finishReason = "STOP") =>
    Response.json({
      candidates: [
        { finishReason, content: { parts: [{ text: JSON.stringify(obj) }] } },
      ],
    });
  for (const [obj, finish] of [
    [{}, "STOP"],
    [good, "SAFETY"],
    [{ ...good, medicines: Array(7).fill(good.medicines[0]) }, "STOP"],
  ] as const) {
    mock.mock.mockImplementation(async () => response(obj, finish));
    await assert.rejects(extractGemini(samples[4].text), /validated/);
  }
  mock.mock.mockImplementation(async () => response(good));
  await assert.rejects(extractGemini("unrelated input"), /validated/);
  assert.equal(
    (await extractGemini(samples[4].text)).rows[0].occurrences[1].amount,
    "1/2",
  );
  mock.mock.mockImplementation(async () =>
    response({
      ...good,
      medicines: [
        {
          ...good.medicines[0],
          occurrenceQuotes: ["ek goli 08:30 par"],
          occurrences: [
            { when: "clock", time: "17:00", unit: "tablet", amount: "9" },
          ],
        },
      ],
    }),
  );
  const ungrounded = (await extractGemini(samples[4].text)).rows[0]
    .occurrences[0];
  assert.equal(ungrounded.amount, "");
  assert.equal(ungrounded.time, "");
});
