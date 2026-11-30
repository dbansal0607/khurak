import { z } from "zod";
import { careAction, caregiverAction } from "@/lib/caregiver";
import { AppError } from "@/lib/errors";
import { readBody } from "@/lib/http";
export async function POST(req: Request) {
  const headers = {
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
  };
  try {
    return Response.json(
      await caregiverAction(careAction.parse(await readBody(req))),
      { headers },
    );
  } catch (e) {
    return Response.json(
      {
        error: {
          code:
            e instanceof AppError
              ? e.code
              : e instanceof z.ZodError
                ? "INVALID_REQUEST"
                : "UNAVAILABLE",
        },
      },
      {
        headers,
        status:
          e instanceof AppError
            ? e.status
            : e instanceof z.ZodError
              ? 400
              : 503,
      },
    );
  }
}
