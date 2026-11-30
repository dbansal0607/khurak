import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { OWNER_COOKIE } from "@/lib/config";
import { readBody } from "@/lib/http";
import { checkRevision, getDraft, quota } from "@/lib/store";
import { identitySchema } from "@/lib/package-identity";
import { lookupReferences } from "@/lib/reference-catalog";
import { preparePackagePhoto, storePhoto } from "@/lib/package-photos";

const base = {
  draftId: z.string().uuid(),
  revision: z.number().int().positive(),
  rowId: z.string().max(80),
  identity: identitySchema,
};
const actions = z.discriminatedUnion("action", [
  z.strictObject({ ...base, action: z.literal("lookup") }),
  z.strictObject({
    ...base,
    action: z.literal("upload"),
    encoded: z.string().min(1).max(60000),
  }),
]);
export async function POST(req: NextRequest) {
  let status = 200,
    result: unknown,
    retry: number | undefined;
  try {
    const input = actions.parse(await readBody(req));
    const owner = req.cookies.get(OWNER_COOKIE)?.value ?? "";
    const draft = await getDraft(input.draftId, owner);
    checkRevision(draft, input.revision, "NEEDS_REVIEW", "VERIFIED");
    if (!draft.review?.rows.some((r) => r.id === input.rowId))
      throw new AppError(422, "INVALID_ROWS", "Unknown package.");
    if (input.action === "lookup") {
      await quota("reference-lookup", owner, 120, 600000);
      result = { candidates: await lookupReferences(input.identity) };
    } else {
      await quota("photo-upload", owner, 18, 600000);
      const bytes = await preparePackagePhoto(input.encoded);
      const id = await storePhoto(
        draft,
        owner,
        input.rowId,
        input.identity,
        bytes,
      );
      result = { id };
    }
  } catch (error) {
    status =
      error instanceof AppError
        ? error.status
        : error instanceof z.ZodError
          ? 400
          : 503;
    retry = error instanceof AppError ? error.retryAfter : undefined;
    result = {
      error: {
        code: error instanceof AppError ? error.code : "PHOTO_UNAVAILABLE",
      },
    };
  }
  return NextResponse.json(result, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      ...(retry ? { "Retry-After": String(retry) } : {}),
    },
  });
}
