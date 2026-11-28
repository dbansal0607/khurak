import { Bolo } from "@/components/Bolo";
import { liveStatus } from "@/lib/extraction";
import { ownerDraft } from "@/lib/owner-page";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const { draft: id } = await searchParams;
  const draft = id ? await ownerDraft(id) : null;
  if (draft?.state === "PUBLISHED") redirect("/bhejo/" + draft.id);
  return (
    <Bolo
      key={draft?.id || "new"}
      liveUnavailable={liveStatus()}
      initial={draft}
    />
  );
}
