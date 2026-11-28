import type { Draft } from "./domain";
import { AppError } from "./errors";
export async function draftRequest(
  path: string,
  method: "POST" | "PATCH",
  body: unknown,
): Promise<Draft> {
  const response = await fetch("/api/drafts" + path, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new AppError(response.status, "BAD_RESPONSE", "The server returned an unreadable response.");
  }
  if (!response.ok)
    throw new AppError(response.status, data.error?.code || "UNEXPECTED", data.error?.message || "Request failed.", Number(response.headers.get("Retry-After")) || undefined);
  return data;
}
