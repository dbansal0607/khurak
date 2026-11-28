import { notFound } from "next/navigation";
import { getCard } from "@/lib/store";
import { Header } from "@/components/Workspace";
import { PatientCard } from "@/components/PatientCard";
import { sarvamEnabled } from "@/lib/sarvam";
export const dynamic = "force-dynamic";
export default async function PatientPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const card = await getCard(token);
  if (!card) notFound();
  return (
    <>
      <Header patient />
      <main id="main" className="patient-page">
        <h1 className="sr-only" lang="hi">
          ख़ुराक दवा कार्ड
        </h1>
        <PatientCard
          card={card}
          cloudToken={sarvamEnabled() ? token : undefined}
        />
      </main>
    </>
  );
}
