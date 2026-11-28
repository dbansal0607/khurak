"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ClipboardCheck,
  Plus,
  Trash2,
  Save,
  ShieldCheck,
  Send,
  FileText,
  AlertCircle,
} from "lucide-react";
import {
  blankOccurrence,
  hasIdentityConflict,
  issuesFor,
  makeCard,
  units,
  type Draft,
  type Medicine,
  type Review,
  type Occurrence,
} from "@/lib/domain";
import { languageOf, type Language } from "@/lib/language";
import { modeName, requestError, translatedMessage, ui } from "@/lib/ui-copy";
import { draftRequest } from "@/lib/client";
import { Workspace } from "./Workspace";
import { Marker, PatientCard } from "./PatientCard";
import { DictateButton } from "./Speech";
import { useContacts } from "./ContactContext";
import styles from "./ReviewEditor.module.css";

export function ReviewEditor({ initial }: { initial: Draft }) {
  const router = useRouter(),
    contacts = useContacts();
  const language = languageOf(initial.language),
    t = ui(language);
  const [draft, setDraft] = useState(initial);
  const [review, setReview] = useState<Review>(() => ({
    ...initial.review!,
    pharmacistPhone:
      initial.review!.pharmacistPhone ||
      (contacts.draftId === initial.id ? contacts.pharmacist : ""),
  }));
  const [signed, setSigned] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const extraction = draft.extraction!;
  const issues = issuesFor(extraction, {
    ...review,
    rows: review.rows.map((row) => ({ ...row, matched: true })),
  });
  const [expanded, setExpanded] = useState<string | null>(null);
  const dirty = JSON.stringify(review) !== JSON.stringify(draft.review);

  function change(next: Review) {
    setReview(next);
    setSigned(false);
    setMessage("");
  }
  function edit(index: number, patch: Partial<Medicine>, clinical = true) {
    change({
      ...review,
      rows: review.rows.map((m, i) =>
        i === index
          ? {
              ...m,
              ...(clinical ? { matched: false, reason: "" } : {}),
              ...patch,
            }
          : m,
      ),
    });
  }
  async function action(kind: "save" | "verify" | "publish") {
    if (busy) return;
    if (kind === "verify" && (!signed || issues.length)) {
      setMessage(
        issues.length
          ? t(
              "Review the highlighted items first.",
              "पहले चिन्हित विवरण जाँचें।",
              "Pehle nishaan lage vivaran jaanchein.",
            )
          : t(
              "Confirm your review before signing.",
              "जाँच पूरी होने की पुष्टि करें।",
              "Jaanch poori hone ki pushti karein.",
            ),
      );
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      let current = draft;
      if (kind !== "publish") {
        const checked =
          kind === "verify"
            ? {
                ...review,
                rows: review.rows.map((row) => ({ ...row, matched: true })),
              }
            : review;
        current = await draftRequest("/" + draft.id, "PATCH", {
          revision: current.revision,
          review: checked,
        });
        setDraft(current);
        setReview(current.review!);
      }
      if (kind === "verify") {
        current = await draftRequest("/" + draft.id + "/verify", "POST", {
          revision: current.revision,
          assertedDemoReview: true,
        });
        setDraft(current);
      }
      if (kind === "publish" || kind === "verify") {
        await draftRequest("/" + draft.id + "/publish", "POST", {
          revision: current.revision,
        });
        router.push("/bhejo/" + draft.id);
      } else
        setMessage(
          t("Review saved.", "बदलाव सहेजे गए।", "Badlaav save ho gaye."),
        );
    } catch (e) {
      setMessage(requestError(language, e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Workspace
      step={1}
      language={language}
      title={t("Check each medicine", "हर दवा जाँचें", "Har dawai jaanchein")}
      intro={t(
        "Compare the package and fictional prescription, then check the wording your patient will receive.",
        "पैक और काल्पनिक पर्चे का मिलान करें, फिर मरीज़ को दिखने वाले निर्देश जाँचें।",
        "Pack aur kalpanik parchi ka milaan karein, phir patient ko dikhne wale nirdesh jaanchein.",
      )}
    >
      <fieldset className={styles.editor} disabled={busy}>
        <div className="review-layout">
          <div className="stack">
            <section className={"panel " + styles.compact} id="source">
              <div className={styles.heading}>
                <h2>
                  <FileText size={20} />
                  {t("Original transcript", "मूल निर्देश", "Mool nirdesh")}
                </h2>
                <span className="mode-label">
                  {modeName(language, extraction.mode)}
                </span>
              </div>
              <blockquote>{draft.transcript}</blockquote>
              <Link href={"/?draft=" + draft.id}>
                {t(
                  "Edit transcript in BOLO",
                  "बोलो में निर्देश बदलें",
                  "Bolo mein nirdesh badlein",
                )}
              </Link>
            </section>
            {review.rows.map((row, i) => (
              <MedicineEditor
                key={row.id}
                row={row}
                number={i + 1}
                language={language}
                evidence={extraction.evidence[i]}
                expanded={expanded === row.id}
                toggle={() => setExpanded(expanded === row.id ? null : row.id)}
                blockers={issues.filter((issue) => issue.id === row.id).length}
                needsReason={
                  !!row.reason ||
                  issues.some(
                    (issue) =>
                      issue.id === row.id &&
                      issue.message.startsWith("Record what"),
                  )
                }
                edit={(patch, clinical) => edit(i, patch, clinical)}
              />
            ))}
            <section className={"panel " + styles.compact}>
              <details>
                <summary>
                  {t(
                    "Patient preview and read-back",
                    "मरीज़ का कार्ड देखें और सुनें",
                    "Patient ka card dekhein aur sunein",
                  )}
                </summary>
                <p>
                  {t(
                    "Read each dose exactly as the patient will see it.",
                    "हर खुराक उसी तरह जाँचें जैसे मरीज़ उसे पढ़ेगा।",
                    "Har khurak waise hi jaanchein jaise patient use padhega.",
                  )}
                </p>
                <PatientCard
                  card={makeCard(review, extraction.mode, 0, language)}
                  preview
                />
              </details>
            </section>
          </div>
          <aside className="panel review-side">
            <div className="panel-title">
              <span className="tile">
                <ClipboardCheck />
              </span>
              <h2>
                {t("Review status", "जाँच की स्थिति", "Jaanch ki sthiti")}
              </h2>
            </div>
            <p>
              {review.rows.length} {t("medicines", "दवाएँ", "dawaiyaan")} ·{" "}
              {issues.length}{" "}
              {t("items to check", "विवरण जाँचें", "vivaran jaanchein")}
            </p>
            {issues.length ? (
              <details className={styles.issues} open>
                <summary className="warn">
                  <AlertCircle size={17} />{" "}
                  {t(
                    "Items to check",
                    "जाँचने वाले विवरण",
                    "Jaanchne wale vivaran",
                  )}{" "}
                  · {issues.length}
                </summary>
                <ul className="issue-list">
                  {issues.map((issue, i) => {
                    const medicine = review.rows.find(
                      (row) => row.id === issue.id,
                    );
                    return (
                      <li key={i}>
                        <a
                          href={"#" + issue.id}
                          onClick={() => setExpanded(issue.id)}
                        >
                          {medicine?.name && (
                            <strong>{medicine.name} · </strong>
                          )}
                          {translatedMessage(language, issue.message)}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </details>
            ) : (
              <p className="ok">
                {t(
                  "All required fields are complete.",
                  "सभी ज़रूरी विवरण पूरे हैं।",
                  "Saare zaroori vivaran poore hain.",
                )}
              </p>
            )}
            <details className="contacts" id="phone">
              <summary>
                {t(
                  "Pharmacist contact",
                  "फ़ार्मासिस्ट का संपर्क",
                  "Pharmacist ka contact",
                )}
              </summary>
              <label>
                {t(
                  "Callback number",
                  "वापस फ़ोन करने का नंबर",
                  "Callback number",
                )}
                <input
                  type="tel"
                  value={review.pharmacistPhone}
                  onChange={(e) =>
                    change({ ...review, pharmacistPhone: e.target.value })
                  }
                />
              </label>
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={review.sharePhone}
                  onChange={(e) =>
                    change({ ...review, sharePhone: e.target.checked })
                  }
                />
                {t(
                  "Show this number on the patient card.",
                  "यह नंबर मरीज़ के कार्ड पर दिखाएँ।",
                  "Yeh number patient ke card par dikhaayein.",
                )}
              </label>
            </details>
            <label className="check-label">
              <input
                type="checkbox"
                checked={signed}
                disabled={busy}
                onChange={(e) => setSigned(e.target.checked)}
              />
              {t(
                "I checked the dummy packages, fictional prescription and patient preview.",
                "मैंने डेमो पैक, काल्पनिक पर्चा और मरीज़ के कार्ड का मिलान कर लिया है।",
                "Maine demo pack, kalpanik parchi aur patient ka card milaa liya hai.",
              )}
            </label>
            <small>
              {t(
                "This records a simulated review. It does not establish a professional credential.",
                "यह काल्पनिक जाँच की पुष्टि है। इससे पेशेवर योग्यता प्रमाणित नहीं होती।",
                "Yeh kalpanik jaanch ki pushti hai. Isse professional yogyata pramaanit nahi hoti.",
              )}
            </small>
            <div className="stack actions">
              <button
                className="secondary"
                disabled={busy}
                onClick={() => action("save")}
              >
                <Save size={17} />
                {t("Save edits", "बदलाव सहेजें", "Badlaav save karein")}
              </button>
              {draft.state === "VERIFIED" && !dirty ? (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => action("publish")}
                >
                  <Send size={17} />
                  {t(
                    "Publish card",
                    "कार्ड प्रकाशित करें",
                    "Card publish karein",
                  )}
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={busy || !signed || issues.length > 0}
                  onClick={() => action("verify")}
                >
                  <ShieldCheck size={17} />
                  {t(
                    "Verify and publish",
                    "जाँचकर प्रकाशित करें",
                    "Jaanchkar publish karein",
                  )}
                </button>
              )}
            </div>
            {message && (
              <p role="status" className="status">
                {message}
              </p>
            )}
          </aside>
        </div>
      </fieldset>
    </Workspace>
  );
}

type EditableText =
  | "name"
  | "strength"
  | "notes"
  | "reason"
  | "condition"
  | "limit";
function MedicineEditor({
  row,
  number,
  language,
  evidence,
  needsReason,
  edit,
  expanded,
  toggle,
  blockers,
}: {
  expanded: boolean;
  toggle: () => void;
  blockers: number;
  row: Medicine;
  number: number;
  language: Language;
  evidence: NonNullable<Draft["extraction"]>["evidence"][number];
  needsReason: boolean;
  edit: (patch: Partial<Medicine>, clinical?: boolean) => void;
}) {
  const t = ui(language);
  const [target, setTarget] = useState<EditableText>("name");
  const fieldNames: Record<EditableText, string> = {
    name: t("Package name", "पैक का नाम", "Pack ka naam"),
    strength: t(
      "Strength, if stated",
      "दवा की ताकत, यदि लिखी हो",
      "Strength, agar likhi ho",
    ),
    notes: t(
      "Patient instructions",
      "मरीज़ के लिए निर्देश",
      "Patient ke liye nirdesh",
    ),
    reason: t(
      "What did you confirm or correct?",
      "पर्चे से क्या मिलाया या सुधारा?",
      "Parchi se kya milaaya ya sudhaara?",
    ),
    condition: t(
      "As-needed condition",
      "ज़रूरत पर लेने की शर्त",
      "Zaroorat par lene ki shart",
    ),
    limit: t("Use limit or interval", "सीमा या अंतराल", "Seema ya antaraal"),
  };
  function dose(index: number, patch: Partial<Occurrence>) {
    edit({
      occurrences: row.occurrences.map((d, i) =>
        i === index ? { ...d, ...patch } : d,
      ),
    });
  }
  function field(key: EditableText) {
    return (
      <label>
        {fieldNames[key]}
        <input
          value={row[key]}
          maxLength={key === "notes" || key === "reason" ? 240 : 160}
          onFocus={() => setTarget(key)}
          onChange={(e) => edit({ [key]: e.target.value }, key !== "reason")}
        />
      </label>
    );
  }
  const unitLabels = {
    tablet: t("tablet", "गोली", "goli"),
    capsule: t("capsule", "कैप्सूल", "capsule"),
    ml: t("ml", "मिलीलीटर", "ml"),
    drop: t("drop", "बूँद", "boond"),
  };
  const timing: Record<Occurrence["when"], string> = {
    "": t("Choose timing", "समय चुनें", "Samay chunein"),
    morning: t("Morning", "सुबह", "Subah"),
    afternoon: t("Afternoon", "दोपहर", "Dopahar"),
    evening: t("Evening", "शाम", "Shaam"),
    night: t("Night", "रात", "Raat"),
    clock: t("Exact local time", "घड़ी का तय समय", "Ghadi ka tay samay"),
    prn: t("As needed", "ज़रूरत पर", "Zaroorat par"),
  };
  const foodLabels: Record<Medicine["food"], string> = {
    "": t("Unstated", "निर्देश नहीं दिया गया", "Nirdesh nahi diya gaya"),
    empty_stomach: t("Empty stomach", "खाली पेट", "Khaali pet"),
    before_food: t("Before food", "खाने से पहले", "Khaane se pehle"),
    with_food: t("With food", "खाने के साथ", "Khaane ke saath"),
    after_food: t("After food", "खाने के बाद", "Khaane ke baad"),
  };
  const prn = row.occurrences.some((d) => d.when === "prn");
  const hasExtra = row.strength || row.food || row.days || row.notes;
  return (
    <section id={row.id} className={"panel medicine-editor " + styles.compact}>
      <div className="medicine-title">
        <Marker number={number} language={language} />
        <h2>
          {row.name || t("Unidentified package", "अज्ञात पैक", "Anjaan pack")}
        </h2>
      </div>
      <div className={styles.chips}>
        {row.occurrences.map((d, i) => (
          <span key={i}>
            {d.time || timing[d.when]} · {d.amount}{" "}
            {d.unit ? unitLabels[d.unit] : "?"}
          </span>
        ))}
        {row.food && <span>{foodLabels[row.food]}</span>}
        {row.days && (
          <span>
            {row.days} {t("days", "दिन", "din")}
          </span>
        )}
      </div>
      <button
        type="button"
        className="secondary"
        aria-expanded={expanded}
        onClick={toggle}
      >
        {blockers > 0 && <AlertCircle size={16} />}{" "}
        {t("Edit medicine", "दवा बदलें", "Dawai badlein")} {number}
        {blockers > 0 && " · " + blockers}
      </button>
      {expanded && (
        <div className={styles.fields}>
          <blockquote>{evidence.quote}</blockquote>
          {[...evidence.warnings, ...evidence.corrections].map((s, i) => (
            <p key={i} className="notice">
              {translatedMessage(language, s)}
            </p>
          ))}
          {(!row.name || hasIdentityConflict(evidence)) && field("name")}
          {hasIdentityConflict(evidence) && (
            <label>
              {t(
                "Re-enter the checked package name to resolve the conflict",
                "नाम का मतभेद सुलझाने के लिए सही पैक का नाम फिर लिखें",
                "Naam ka matbhed suljhaane ke liye sahi pack ka naam phir likhein",
              )}
              <input
                value={row.confirmedName || ""}
                maxLength={160}
                onChange={(e) =>
                  edit({ confirmedName: e.target.value, matched: false }, false)
                }
              />
            </label>
          )}
          <fieldset className="dose-fieldset">
            <legend>
              {t("Schedule and dose", "समय और खुराक", "Samay aur khurak")}
            </legend>
            {row.occurrences.map((d, i) => (
              <div className="occurrence" key={i}>
                <label>
                  {t("Timing", "समय", "Samay")}
                  <select
                    value={d.when}
                    onChange={(e) =>
                      dose(i, {
                        when: e.target.value as Occurrence["when"],
                        time: "",
                      })
                    }
                  >
                    {Object.entries(timing).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                {d.when === "clock" && (
                  <label>
                    {t("Local clock time", "स्थानीय समय", "Local samay")}
                    <input
                      type="time"
                      value={d.time}
                      onChange={(e) => dose(i, { time: e.target.value })}
                    />
                  </label>
                )}
                <label>
                  {t("Amount", "मात्रा", "Maatra")}
                  <input
                    value={d.amount}
                    maxLength={12}
                    placeholder="1/2"
                    onChange={(e) => dose(i, { amount: e.target.value })}
                  />
                </label>
                <label>
                  {t("Unit", "इकाई", "Unit")}
                  <select
                    value={d.unit}
                    onChange={(e) =>
                      dose(i, { unit: e.target.value as Occurrence["unit"] })
                    }
                  >
                    <option value="">
                      {t("Choose unit", "इकाई चुनें", "Unit chunein")}
                    </option>
                    {units.map((u) => (
                      <option key={u} value={u}>
                        {unitLabels[u]}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={
                    t("Remove dose", "खुराक हटाएँ", "Khurak hataayein") +
                    " " +
                    (i + 1)
                  }
                  onClick={() =>
                    edit({
                      occurrences: row.occurrences.filter((_, j) => i !== j),
                    })
                  }
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
            <button
              className="text-button"
              disabled={row.occurrences.length >= 12}
              onClick={() =>
                edit({ occurrences: [...row.occurrences, blankOccurrence()] })
              }
            >
              <Plus size={16} />
              {t(
                "Add another dose",
                "एक और खुराक जोड़ें",
                "Ek aur khurak jodein",
              )}
            </button>
          </fieldset>
          {(prn || row.condition || row.limit) && (
            <div className="field-grid">
              {field("condition")}
              {field("limit")}
            </div>
          )}
          <details className={styles.more} open={hasExtra ? true : undefined}>
            <summary>
              {t(
                "Package details, food and duration",
                "पैक का विवरण, भोजन और अवधि",
                "Pack ki details, bhojan aur avadhi",
              )}
            </summary>
            <div className="field-grid">
              {row.name && !hasIdentityConflict(evidence) && field("name")}
              {field("strength")}
            </div>
            <div className="field-grid">
              <label>
                {t("Food rule", "भोजन के निर्देश", "Bhojan ke nirdesh")}
                <select
                  value={row.food}
                  onChange={(e) =>
                    edit({ food: e.target.value as Medicine["food"] })
                  }
                >
                  {Object.entries(foodLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t(
                  "Duration in days, if stated",
                  "अवधि (दिन), यदि बताई हो",
                  "Avadhi (din), agar bataayi ho",
                )}
                <input
                  value={row.days}
                  maxLength={4}
                  inputMode="numeric"
                  onChange={(e) => edit({ days: e.target.value })}
                />
              </label>
            </div>
            {field("notes")}
          </details>
          {needsReason && field("reason")}
          <div className="row-dictation">
            <DictateButton
              language={language}
              onWords={(w) =>
                edit(
                  {
                    [target]: [row[target], w]
                      .filter(Boolean)
                      .join(" ")
                      .slice(
                        0,
                        target === "notes" || target === "reason" ? 240 : 160,
                      ),
                  },
                  target !== "reason",
                )
              }
            />
            <small>
              {t("Dictation field", "जिसमें बोलना है", "Dictation field")} ·{" "}
              {fieldNames[target]}
            </small>
          </div>
        </div>
      )}
    </section>
  );
}
