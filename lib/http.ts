import { appOrigin } from "./config";
import { AppError } from "./errors";

export async function readBody(req: Request) {
  if (
    req.headers.get("origin") !== appOrigin() ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json"
  ) {
    throw new AppError(
      403,
      "ORIGIN",
      "This request must come from the configured Khurak application origin.",
    );
  }
  const reader = req.body?.getReader();
  if (!reader)
    throw new AppError(400, "INVALID_JSON", "A JSON request is required.");
  let total = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    total += part.value.byteLength;
    if (total > 65536) {
      await reader.cancel();
      throw new AppError(413, "TOO_LARGE", "Request exceeds 64 KiB.");
    }
    chunks.push(part.value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new AppError(400, "INVALID_JSON", "Malformed JSON.");
  }
}
