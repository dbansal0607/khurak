import { notFound, redirect } from "next/navigation";
import { ownerDraft } from "@/lib/owner-page";
import { getCard } from "@/lib/store";
import { appOrigin } from "@/lib/config";
import { Handoff } from "@/components/Handoff";
export const dynamic = "force-dynamic";
export default async function BhejoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const d = await ownerDraft((await params).id);
  if (d.state !== "PUBLISHED" || !d.cardToken) redirect("/check/" + d.id);
  const card = await getCard(d.cardToken);
  if (!card) notFound();
  return (
    <Handoff
      interfaceLanguage={d.interfaceLanguage}
      draftId={d.id}
      initialRevision={d.revision}
      initialSharePhone={Boolean(d.review?.sharePhone)}
      card={card}
      url={appOrigin() + "/c/" + d.cardToken}
    />
  );
}
