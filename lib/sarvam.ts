import { AppError } from "./errors";
import type { Language } from "./language";
export const sarvamEnabled = () =>
  Boolean(process.env.ENABLE_SARVAM === "true" && process.env.SARVAM_API_KEY);
export async function synthesizeReviewedLine(text: string, language: Language = "hi") {
  if (!sarvamEnabled())
    throw new AppError(
      503,
      "KEY_NOT_CONFIGURED",
      "Sarvam audio is unavailable.",
    );
  if (!text || text.length > 2500)
    throw new AppError(
      422,
      "AUDIO_LENGTH",
      "Instruction exceeds the audio limit.",
    );
  let response: Response;
  try {
    response = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": process.env.SARVAM_API_KEY!,
      },
      body: JSON.stringify({
        text,
        target_language_code: language === "en" ? "en-IN" : "hi-IN",
        model: "bulbul:v3",
        speaker: "shubh",
        output_audio_codec: "wav",
      }),
    });
  } catch {
    throw new AppError(
      503,
      "AUDIO_DELIVERY",
      "Audio service is unavailable.",
    );
  }
  if (!response.ok)
    throw new AppError(
      response.status === 429 ? 429 : 503,
      "AUDIO_UNAVAILABLE",
      "Audio service is unavailable.",
    );
  const data = await response.json().catch(() => {
    throw new AppError(502, "AUDIO_INVALID", "Invalid audio response.");
  });
  const encoded = data.audios?.[0];
  if (
    typeof encoded !== "string" ||
    !encoded.length ||
    encoded.length > 8_000_000
  )
    throw new AppError(502, "AUDIO_INVALID", "Invalid audio response.");
  const wav = Buffer.from(encoded, "base64");
  if (!hasWaveAudio(wav))
    throw new AppError(502, "AUDIO_INVALID", "Invalid audio format.");
  return new Uint8Array(wav);
}

function hasWaveAudio(wav: Buffer) {
  if (wav.length < 44 || wav.toString("ascii", 0, 4) !== "RIFF" || wav.toString("ascii", 8, 12) !== "WAVE") return false;
  const end = wav.readUInt32LE(4) + 8;
  if (end > wav.length) return false;
  let hasFormat = false;
  for (let offset = 12; offset + 8 <= end;) {
    const tag = wav.toString("ascii", offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    if (size > end - offset - 8) return false;
    if (tag === "fmt " && size >= 16) hasFormat = true;
    if (tag === "data" && hasFormat && size > 0) return true;
    offset += 8 + size + (size % 2);
  }
  return false;
}
