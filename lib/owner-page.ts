import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getDraft } from "./store";
import { OWNER_COOKIE } from "./config";
import { AppError } from "./errors";
export async function ownerDraft(id: string) {
  const token = (await cookies()).get(OWNER_COOKIE)?.value;
  if (!token) notFound();
  try {
    return await getDraft(id, token);
  } catch (e) {
    if (e instanceof AppError && e.status === 404) notFound();
    throw e;
  }
}
