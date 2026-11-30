export type PatientPair = { admin: string; invite: string; label: string };
export type CareEvent = {
  id: string;
  due: number;
  status: "requested" | "displayed" | "cancelled";
};
export async function caregiverRequest<T>(
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch("/api/caregiver", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
