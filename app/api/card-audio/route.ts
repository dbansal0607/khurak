import { z } from "zod";
import { readBody } from "@/lib/http";
import { getCard, quota } from "@/lib/store";
import { sarvamEnabled, synthesizeReviewedLine } from "@/lib/sarvam";
import { spokenLine } from "@/lib/domain";
import { languageOf } from "@/lib/language";
import { AppError } from "@/lib/errors";
export async function POST(req: Request) {
  try {
    const input = z
      .strictObject({
        token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
        number: z.number().int().min(1).max(6),
        occurrence: z.number().int().min(0).max(11),
      })
      .parse(await readBody(req));
    if (!sarvamEnabled())
      throw new AppError(
        503,
        "KEY_NOT_CONFIGURED",
        "Sarvam audio is unavailable.",
      );
    const card = await getCard(input.token),
      medicine = card?.medicines.find((m) => m.number === input.number);
    const dose = medicine?.instructions[input.occurrence];
    if (!medicine || !dose)
      throw new AppError(404, "UNAVAILABLE", "Card unavailable.");
    const language = languageOf(card?.locale);
    const line = spokenLine(medicine, dose, language);
    await quota("card-audio", input.token, 24, 60000);
    await quota("audio-characters", "global", 20000, 86400000, line.length);
    return new Response(await synthesizeReviewedLine(line, language), {
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    const status = e instanceof AppError ? e.status : e instanceof z.ZodError ? 400 : 503;
    const code = e instanceof AppError ? e.code : e instanceof z.ZodError ? "INVALID_REQUEST" : "AUDIO_STORAGE";
    return Response.json(
      { error: { code } },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
