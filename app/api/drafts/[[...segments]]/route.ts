import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { reviewSchema, WEEK } from "@/lib/domain";
import { isCourseDate } from "@/lib/course-calendar";
import { AppError } from "@/lib/errors";
import { extractDemo, extractGemini, liveStatus } from "@/lib/extraction";
import { appOrigin, OWNER_COOKIE } from "@/lib/config";
import * as store from "@/lib/store";
import { readBody } from "@/lib/http";
import { languages, languageOf } from "@/lib/language";
import { extractLocal } from "@/lib/local-extraction";

export const dynamic = "force-dynamic";
const textSchema = z
  .string()
  .min(1)
  .max(4000)
  .refine((t) => t.trim().length > 0);
const rev = z.number().int().positive();
const language = z.enum(languages).optional();
const localeFields = { language, interfaceLanguage: language, speechLanguage: language };
const createBody = z.strictObject({ transcript: textSchema, ...localeFields });
const patchBody = z.union([
  z.strictObject({ revision: rev, transcript: textSchema, ...localeFields }),
  z.strictObject({ revision: rev, review: reviewSchema }),
]);
type Context = { params: Promise<{ segments?: string[] }> };
function reply(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
async function route(req: NextRequest, ctx: Context) {
  try {
    const parts = (await ctx.params).segments || [];
    const [id, action] = parts;
    const cookie = req.cookies.get(OWNER_COOKIE)?.value || "";
    const owner = /^[A-Za-z0-9_-]{43}$/.test(cookie) ? cookie : "";
    const invalid = () =>
      new AppError(404, "UNAVAILABLE", "This action or draft is unavailable.");
    if (parts.length > 2) throw invalid();
    if (req.method === "GET") {
      if (!id || action || !owner) throw invalid();
      return reply(await store.getDraft(id, owner));
    }
    const body = await readBody(req);
    if (!id && req.method === "POST") {
      const input = createBody.parse(body),
        capability = owner || store.secret();
      await store.quota("all-creates", "global", 100, 3600000);
      await store.quota("creates", capability, 10, 600000);
      const draft = await store.createDraft(capability, input.transcript, input.language, input.interfaceLanguage, input.speechLanguage);
      const response = reply(draft, 201);
      response.cookies.set(OWNER_COOKIE, capability, {
        httpOnly: true,
        sameSite: "strict",
        secure: appOrigin().startsWith("https:"),
        path: "/",
        maxAge: WEEK / 1000,
      });
      return response;
    }
    if (!id || !owner) throw invalid();
    const draft = await store.getDraft(id, owner);
    if (req.method === "PATCH" && !action) {
      const input = patchBody.parse(body);
      if ("transcript" in input) {
        store.checkRevision(
          draft,
          input.revision,
          "DRAFT",
          "NEEDS_REVIEW",
          "VERIFIED",
        );
        return reply(
          await store.saveTranscript(draft, owner, input.transcript, input.language, input.interfaceLanguage, input.speechLanguage),
        );
      }
      store.checkRevision(draft, input.revision, "NEEDS_REVIEW", "VERIFIED");
      return reply(await store.saveReview(draft, owner, input.review));
    }
    if (req.method !== "POST") throw invalid();
    if (action === "extract") {
      const input = z
        .strictObject({ revision: rev, mode: z.enum(["demo", "local", "gemini"]) })
        .parse(body);
      store.checkRevision(draft, input.revision, "DRAFT");
      if (input.mode === "gemini" && liveStatus())
        throw new AppError(503, "LIVE_UNAVAILABLE", liveStatus());
      await store.quota("extract:" + input.mode, owner, input.mode === "gemini" ? 10 : 60, 600000);
      if (input.mode === "gemini")
        await store.quota("all-live", "global", 25, 86400000);
      const result =
        input.mode === "demo"
          ? extractDemo(draft.transcript, languageOf(draft.language))
          : input.mode === "local"
            ? extractLocal(draft.transcript, languageOf(draft.language))
            : await extractGemini(draft.transcript, languageOf(draft.language));
      return reply(await store.saveExtraction(draft, owner, result));
    }
    if (action === "confirm") {
      const input=z.strictObject({revision:rev, assertedDemoReview:z.literal(true), review:reviewSchema}).parse(body);
      if (draft.state !== "PUBLISHED") await store.quota("publish",owner,6,600000);
      return reply(await store.confirmReview(draft,owner,input.revision,input.review),draft.state==="PUBLISHED"?200:201);
    }
    if (action === "verify") {
      const input = z
        .strictObject({ revision: rev, assertedDemoReview: z.literal(true) })
        .parse(body);
      store.checkRevision(draft, input.revision, "NEEDS_REVIEW");
      return reply(await store.verify(draft, owner));
    }
    if (action === "publish") {
      const input = z.strictObject({ revision: rev }).parse(body);
      if (draft.state !== "PUBLISHED")
        await store.quota("publish", owner, 6, 600000);
      return reply(
        await store.publish(id, owner, input.revision),
        draft.state === "PUBLISHED" ? 200 : 201,
      );
    }
    if (action === "handoff") {
      const input = z
        .strictObject({
          revision: rev,
          courseStart: z
            .string()
            .refine((v) => v === "" || isCourseDate(v))
            .optional(),
          pharmacistPhone: z.string().max(32),
          sharePhone: z.boolean(),
        })
        .parse(body);
      return reply(
        await store.saveHandoff(draft, owner, input.revision, {
          courseStart: input.courseStart || undefined,
          pharmacistPhone: input.pharmacistPhone,
          sharePhone: input.sharePhone,
        }),
      );
    }
    throw invalid();
  } catch (e) {
    if (e instanceof z.ZodError)
      return reply(
        {
          error: {
            code: "INVALID_REQUEST",
            message: "Invalid or unexpected request fields.",
          },
        },
        400,
      );
    const error =
      e instanceof AppError
        ? e
        : e instanceof Error && (e.name === "LibsqlError" || /storage|database|sqlite|SQLITE|EACCES|EROFS|ECONNREFUSED/.test(e.message))
          ? new AppError(503, "STORAGE_UNAVAILABLE", "Storage is temporarily unavailable. Please retry.")
        : new AppError(
            500,
            "UNEXPECTED",
            "The request could not be completed. Please retry.",
          );
    const response = reply(
      { error: { code: error.code, message: error.message } },
      error.status,
    );
    if (error.status === 429 && error.retryAfter) response.headers.set("Retry-After", String(error.retryAfter));
    return response;
  }
}
export { route as GET, route as POST, route as PATCH };
