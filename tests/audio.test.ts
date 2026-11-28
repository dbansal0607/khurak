import test from "node:test";
import assert from "node:assert/strict";
import { synthesizeReviewedLine } from "../lib/sarvam";

test("optional Sarvam handles missing credentials, exhausted credits, invalid audio and a valid WAV response", async (t) => {
  const oldKey = process.env.SARVAM_API_KEY;
  const oldEnabled = process.env.ENABLE_SARVAM;
  t.after(() => {
    for (const [key,value] of Object.entries({SARVAM_API_KEY:oldKey,ENABLE_SARVAM:oldEnabled})) {
      if (value === undefined) delete process.env[key];
      else process.env[key]=value;
    }
  });
  delete process.env.SARVAM_API_KEY;
  await assert.rejects(synthesizeReviewedLine("काल्पनिक निर्देश"), /unavailable/);
  process.env.ENABLE_SARVAM="true";
  process.env.SARVAM_API_KEY="mock-only";
  const provider=t.mock.method(globalThis,"fetch");
  provider.mock.mockImplementation(async()=>new Response(null,{status:402}));
  await assert.rejects(synthesizeReviewedLine("काल्पनिक निर्देश"),/unavailable/);
  provider.mock.mockImplementation(async()=>Response.json({audios:["abcd"]}));
  await assert.rejects(synthesizeReviewedLine("काल्पनिक निर्देश"),/format/);
  const header=Buffer.from("RIFF0000WAVEfmt ");
  provider.mock.mockImplementation(async()=>Response.json({audios:[header.toString("base64")]}));
  assert.deepEqual(await synthesizeReviewedLine("काल्पनिक निर्देश"),new Uint8Array(header));
});
