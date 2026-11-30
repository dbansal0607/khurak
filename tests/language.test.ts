import test from "node:test";
import assert from "node:assert/strict";
import { localizeCard, makeCard, spokenLine } from "../lib/domain";
import { extractDemo } from "../lib/extraction";
import { languageOf, languages } from "../lib/language";
import { samples } from "../lib/samples";

test("published wording preserves reviewed identifiers and literal free text in every language", () => {
  assert.equal(languageOf("hi-IN"), "hi");
  for (const language of languages) {
    const {rows} = extractDemo(samples[4].text, language);
    Object.assign(rows[0], { name: "Fictional A", strength: "12 mg", days: "3", food: "after_food", notes: "Reviewed literal" });
    const card = makeCard({rows, sharePhone: false, pharmacistPhone: ""}, "demo", 0, language);
    const m = card.medicines[0];
    assert.equal(card.locale, language);
    assert.equal(m.days, "3");
    const line = spokenLine(m, m.instructions[1], language);
    for (const literal of ["Fictional A", "12 mg", "20:15", "1/2", "Reviewed literal"])
      assert.ok(line.includes(literal));
    assert.ok(line.includes({en: "Circle", hi: "गोला", hinglish: "Gola"}[language]));
    assert.ok(line.includes({en: "After food", hi: "खाने के बाद", hinglish: "Khaane ke baad"}[language]));
    assert.equal(extractDemo(samples[5].text, language).rows[0].limit,
      { en: "At most once a day", hi: "दिन में अधिकतम एक बार", hinglish: "Din mein adhiktam ek baar" }[language]);
  }
});

test("localizeCard translates card food, quantities and instruction details dynamically", () => {
  const { rows } = extractDemo(samples[4].text, "en");
  Object.assign(rows[0], {
    name: "Fictional A",
    strength: "12 mg",
    days: "3",
    food: "after_food",
    notes: "Keep dry",
  });
  const enCard = makeCard({ rows, sharePhone: false, pharmacistPhone: "" }, "local", 0, "en");
  assert.equal(localizeCard(enCard, "en"), enCard);

  const hiCard = localizeCard(enCard, "hi");
  assert.equal(hiCard.locale, "hi");
  assert.equal(hiCard.medicines[0].foodLabel, "खाने के बाद");
  assert.equal(hiCard.medicines[0].instructions[0].quantity, "1 गोली");
  assert.equal(hiCard.medicines[0].instructions[1].quantity, "1/2 गोली");
  assert.ok(hiCard.medicines[0].instructions[1].text.includes("खाने के बाद"));
  assert.ok(hiCard.medicines[0].instructions[1].text.includes("Keep dry"));
  assert.ok(spokenLine(hiCard.medicines[0], hiCard.medicines[0].instructions[1], "hi").includes("गोला"));

  const hgCard = localizeCard(hiCard, "hinglish");
  assert.equal(hgCard.locale, "hinglish");
  assert.equal(hgCard.medicines[0].foodLabel, "Khaane ke baad");
  assert.equal(hgCard.medicines[0].instructions[0].quantity, "1 goli");
  assert.equal(hgCard.medicines[0].instructions[1].quantity, "1/2 goli");
});
