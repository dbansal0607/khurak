import test from "node:test";
import assert from "node:assert/strict";
import { selectVoice, voiceLocale } from "../lib/voices";

test("narration selects a matching installed voice and avoids unrelated fallback", () => {
  const indian = { lang: "en_IN", localService: true };
  const british = { lang: "en-GB", localService: true };
  const hindi = { lang: "hi-IN", localService: true };
  assert.equal(selectVoice([british, hindi, indian], "en"), indian);
  assert.equal(selectVoice([british], "en"), british);
  assert.equal(selectVoice([british, hindi], "hinglish"), hindi);
  assert.equal(selectVoice([{ lang: "hi-IN", localService: false }, hindi], "hi"), hindi);
  assert.equal(selectVoice([hindi], "en"), undefined);
  assert.equal(selectVoice([], "hi"), undefined);
  assert.equal(voiceLocale("hinglish"), "hi-IN");
});
