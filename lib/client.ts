import type { Draft } from "./domain";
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
    throw new Error("The server could not be reached. Try again.");
  }
  if (!response.ok)
    throw new Error(data.error?.message || "Request failed. Try again.");
  return data;
}
