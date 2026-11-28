import { Clock3, Sunrise, Sun, Moon, HandHeart, Phone } from "lucide-react";
import {
  entriesFor,
  markers,
  sectionTitles,
  spokenLine,
  type Card,
  type Section,
} from "@/lib/domain";
import { Listen } from "./Speech";
const icons = {
  morning: Sunrise,
  afternoon: Sun,
  night: Moon,
  clock: Clock3,
  prn: HandHeart,
};
export function Marker({
  number,
  hindi = false,
}: {
  number: number;
  hindi?: boolean;
}) {
  const [en, hi, glyph, color] = markers[number - 1];
  return (
    <span
      className="marker"
      aria-label={
        (hindi ? "दवा " : "Medicine ") + number + " · " + (hindi ? hi : en)
      }
    >
      <b style={{ color }} aria-hidden="true">
        {glyph}
      </b>
      <strong>{number}</strong>
      <span>{hindi ? hi : en}</span>
    </span>
  );
}
export function PatientCard({
  card,
  preview = false,
  cloudToken,
}: {
  card: Card;
  preview?: boolean;
  cloudToken?: string;
}) {
  const sections = (Object.keys(sectionTitles) as Section[]).sort(
    (a, b) =>
      Number(!!entriesFor(card, b).length) -
      Number(!!entriesFor(card, a).length),
  );
  const lines = sections.flatMap((s) =>
    entriesFor(card, s).map(({ medicine, dose }) => spokenLine(medicine, dose)),
  );
  return (
    <article lang="hi" className={"patient-card" + (preview ? " preview" : "")}>
      <div className="patient-heading">
        <div>
          <span className="mode-label">
            {card.mode === "demo" ? "डेमो मोड" : "जेमिनी से तैयार"} · हिन्दी
          </span>
          <h2>आपका दवा कार्ड</h2>
        </div>
        {lines.length > 0 && <Listen lines={lines} label="सभी निर्देश सुनिए" />}
      </div>
      {sections.map((section) => {
        const entries = entriesFor(card, section),
          Icon = icons[section];
        if (!entries.length && (section === "prn" || section === "clock"))
          return null;
        return (
          <section key={section} className="day-section">
            <h3>
              <Icon aria-hidden="true" />
              {sectionTitles[section]}
            </h3>
            {entries.length ? (
              entries.map(({ medicine: m, dose: d }, i) => (
                <div className="dose-card" key={m.number + "-" + i}>
                  <Marker number={m.number} hindi />
                  <div>
                    <strong className="patient-name">
                      {m.name}
                      {m.strength ? " · " + m.strength : ""}
                    </strong>
                    {d.time && (
                      <p>
                        <strong>{d.time} बजे</strong>
                      </p>
                    )}
                    <p>{d.text || "निर्देश की जाँच बाकी है।"}</p>
                  </div>
                  <Listen
                    lines={[spokenLine(m, d)]}
                    cloud={
                      cloudToken
                        ? {
                            token: cloudToken,
                            number: m.number,
                            occurrence: m.instructions.indexOf(d),
                          }
                        : undefined
                    }
                  />
                </div>
              ))
            ) : (
              <p className="empty-slot">इस समय की कोई दवा दर्ज नहीं है।</p>
            )}
          </section>
        );
      })}
      {card.pharmacistPhone && (
        <a className="primary" href={"tel:" + card.pharmacistPhone}>
          <Phone size={20} /> फ़ार्मासिस्ट को फ़ोन करें
        </a>
      )}
      <p className="patient-disclaimer">
        यह काल्पनिक उदाहरण है। ख़ुराक चिकित्सा सलाह नहीं देता।
      </p>
    </article>
  );
}
