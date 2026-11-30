import { notFound } from "next/navigation";
import { getCard, digest } from "@/lib/store";
import { languageOf, pick } from "@/lib/language";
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
  const language = languageOf(card.locale);
  return (
    <>
      <Header patient language={language} />
      <main id="main" className="patient-page">
        <h1
          className="sr-only"
          lang={language === "hinglish" ? "hi-Latn" : language}
        >
          {pick(
            language,
            "Khurak medicine card",
            "ख़ुराक दवा कार्ड",
            "Khurak dawai card",
          )}
        </h1>
        <PatientCard
          card={card}
          cardToken={token}
          trackingId={digest("journal:" + token).slice(0, 32)}
          cloudToken={sarvamEnabled() ? token : undefined}
        />
      </main>
    </>
  );
}
