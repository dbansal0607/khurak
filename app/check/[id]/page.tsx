import { redirect } from "next/navigation";
import { ownerDraft } from "@/lib/owner-page";
import { ReviewEditor } from "@/components/ReviewEditor";
export const dynamic = "force-dynamic";
export default async function CheckPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const d = await ownerDraft((await params).id);
  if (d.state === "PUBLISHED") redirect("/bhejo/" + d.id);
  if (!d.extraction || !d.review) redirect("/");
  return <ReviewEditor initial={d} />;
}
