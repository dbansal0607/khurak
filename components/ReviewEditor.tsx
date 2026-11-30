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
  clockPattern,
  hasIdentityConflict,
  issuesFor,
  makeCard,
  shapeLabel,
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
import { identityKey } from "@/lib/package-identity";
import { ReviewPhoto } from "./ReviewPhoto";
import { DictateButton } from "./Speech";
import styles from "./ReviewEditor.module.css";

export function ReviewEditor({ initial }: { initial: Draft }) {
  const router = useRouter();
  const language = languageOf(initial.interfaceLanguage ?? initial.language),
    t = ui(language);
  const [draft, setDraft] = useState(initial);
  const [review, setReview] = useState<Review>(() => ({
    ...initial.review!,
  }));
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const extraction = draft.extraction!;
  const issues = issuesFor(extraction, {
    ...review,
    rows: review.rows.map((row) => ({ ...row, matched: true })),
  });
  const [expanded, setExpanded] = useState<string | null>(()=>issues.find(issue=>review.rows.some(row=>row.id===issue.id))?.id ?? null);
  const dirty = JSON.stringify(review) !== JSON.stringify(draft.review);

  function edit(index: number, patch: Partial<Medicine>, clinical = true) {
    setMessage("");
    setReview((previous) => ({
      ...previous,
      rows: previous.rows.map((medicine, i) => {
        if (i !== index) return medicine;
        const next = {
          ...medicine,
          ...(clinical ? { matched: false, reason: "" } : {}),
          ...patch,
        };
        if (identityKey(medicine) !== identityKey(next)) {
          delete next.photoChoice;
          delete next.confirmedName;
        }
        return next;
      }),
    }));
  }
  async function action(kind: "save" | "verify" | "publish") {
    if (busy || listening) return;
    if (kind === "verify" && issues.length) {
      setMessage(
        issues.length
          ? t("Review the highlighted items first.")
          : t("Confirm your review before signing."),
      );
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (kind === "save") {
        const saved = await draftRequest("/" + draft.id, "PATCH", {
          revision: draft.revision,
          review,
        });
        setDraft(saved);
        setReview(saved.review!);
        setMessage(t("Review saved."));
        setBusy(false);
      } else {
        if (kind === "verify")
          await draftRequest("/" + draft.id + "/confirm", "POST", {
            revision: draft.revision,
            assertedDemoReview: true,
            review: {
              ...review,
              rows: review.rows.map((row) => ({ ...row, matched: true })),
            },
          });
        else
          await draftRequest("/" + draft.id + "/publish", "POST", {
            revision: draft.revision,
          });
        router.push("/bhejo/" + draft.id);
      }
    } catch (e) {
      setMessage(requestError(language, e));
      setBusy(false);
    }
  }

  return (
    <Workspace
      step={1}
      language={language}
      title={t("Check each medicine")}
      intro={t(
        "Compare the package and fictional prescription, then check the wording your patient will receive.",
      )}
    >
      <fieldset className={styles.editor} disabled={busy}>
        <div className="review-layout">
          <div className="stack">
            <section className={"panel " + styles.compact} id="source">
              <div className={styles.heading}>
                <h2>
                  <FileText size={20} />
                  {t("Original transcript")}
                </h2>
                <span className="mode-label">
                  {modeName(language, extraction.mode)}
                </span>
              </div>
              <details>
                <summary>{t("Compare original wording")}</summary>
                <blockquote>{draft.transcript}</blockquote>
              </details>
              <Link href={"/?draft=" + draft.id}>
                {t("Edit transcript in BOLO")}
              </Link>
            </section>
            {review.rows.map((row, i) => (
              <MedicineEditor
                key={row.id}
                draftId={draft.id}
                revision={draft.revision}
                row={row}
                number={i + 1}
                language={language}
                speechLanguage={initial.speechLanguage ?? language}
                onDictationChange={setListening}
                evidence={extraction.evidence[i]}
                expanded={expanded === row.id}
                toggle={() => setExpanded(expanded === row.id ? null : row.id)}
                blockers={issues.filter((issue) => issue.id === row.id).length}
                needsReason={
                  !!row.reason.trim() ||
                  issues.some(
                    (issue) =>
                      issue.id === row.id &&
                      issue.message.startsWith("Record what"),
                  )
                }
                disabled={busy}
                edit={(patch, clinical) => edit(i, patch, clinical)}
              />
            ))}
            <section className={"panel " + styles.compact}>
              <details>
                <summary>{t("Patient preview and read-back")}</summary>
                <p>{t("Read each dose exactly as the patient will see it.")}</p>
                <PatientCard
                  card={makeCard(
                    review,
                    extraction.mode,
                    0,
                    languageOf(initial.language),
                  )}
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
              <h2>{t("Review status")}</h2>
            </div>
            <p>
              {review.rows.length} {t("medicines")} · {issues.length}{" "}
              {t("items to check")}
            </p>
            {issues.length ? (
              <details className={styles.issues} open>
                <summary className="warn">
                  <AlertCircle size={17} /> {t("Items to check")} ·{" "}
                  {issues.length}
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
              <p className="ok">{t("All required fields are complete.")}</p>
            )}
            <p>
              {t(
                "By selecting Confirm reviewed, I affirm that every instruction matches the prescription, dispensed package and patient preview.",
              )}
            </p>
            <small>
              {t(
                "This records a simulated review. It does not establish a professional credential.",
              )}
            </small>
            <div className="stack actions">
              <button
                className="secondary"
                disabled={busy}
                onClick={() => action("save")}
              >
                <Save size={17} />
                {t("Save edits")}
              </button>
              {draft.state === "VERIFIED" && !dirty ? (
                <button
                  className="primary"
                  disabled={busy || listening}
                  onClick={() => action("publish")}
                >
                  <Send size={17} />
                  {t("Publish card")}
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={busy || listening || issues.length > 0}
                  onClick={() => action("verify")}
                >
                  <ShieldCheck size={17} />
                  {t("Confirm reviewed")}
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
  draftId,
  revision,
  row,
  number,
  language,
  speechLanguage,
  onDictationChange,
  evidence,
  needsReason,
  edit,
  expanded,
  toggle,
  blockers,
  disabled,
}: {
  draftId: string;
  revision: number;
  expanded: boolean;
  toggle: () => void;
  blockers: number;
  disabled: boolean;
  row: Medicine;
  number: number;
  language: Language;
  speechLanguage: Language;
  onDictationChange: (active: boolean) => void;
  evidence: NonNullable<Draft["extraction"]>["evidence"][number];
  needsReason: boolean;
  edit: (patch: Partial<Medicine>, clinical?: boolean) => void;
}) {
  const t = ui(language);
  const [target, setTarget] = useState<EditableText>("name");
  const [moreOpen, setMoreOpen] = useState(() => blockers === 0 && !needsReason);
  const fieldNames: Record<EditableText, string> = {
    name: t("Package name"),
    strength: t("Strength, if stated"),
    notes: t("Patient instructions"),
    reason: t("What did you confirm or correct?"),
    condition: t("As-needed condition"),
    limit: t("Use limit or interval"),
  };
  function dose(index: number, patch: Partial<Occurrence>) {
    edit({
      occurrences: row.occurrences.map((d, i) =>
        i === index ? { ...d, ...(patch.when !== undefined && (patch.when==="clock" || patch.when==="prn" || !patch.when) ? {reminderTime:undefined}:{}), ...patch } : d,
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
    tablet: t("tablet"),
    capsule: t("capsule"),
    ml: t("ml"),
    drop: t("drop"),
  };
  const timing: Record<Occurrence["when"], string> = {
    "": t("Choose timing"),
    morning: t("Morning"),
    afternoon: t("Afternoon"),
    evening: t("Evening"),
    night: t("Night"),
    clock: t("Exact local time"),
    prn: t("As needed"),
  };
  const foodLabels: Record<Medicine["food"], string> = {
    "": t("Unstated"),
    empty_stomach: t("Empty stomach"),
    before_food: t("Before food"),
    with_food: t("With food"),
    after_food: t("After food"),
  };
  const prn = row.occurrences.some((d) => d.when === "prn");
  const prnIncomplete = prn && (!row.condition.trim() || !row.limit.trim());
  const hasExtra = row.strength || row.food || row.days || row.notes;
  const altMatch =
    /(?:doctor ne|prescription (?:says|lists|reads)|instead of|के बदले)\s+([A-Za-z0-9\u0900-\u097f][A-Za-z0-9\s\u0900-\u097f-]{1,40}?)(?:\s+(?:likha|likhi|लिखा|लिखी)|[,.;।]|$)/i.exec(
      evidence.quote,
    );
  const altName = altMatch?.[1]?.trim();
  const prnConditionOptions = [
    t("Fever", "बुखार होने पर", "Bukhar hone par"),
    t("Pain", "दर्द होने पर", "Dard hone par"),
    t("Headache", "सिरदर्द होने पर", "Sir dard hone par"),
    t("Acidity", "एसिडिटी होने पर", "Acidity hone par"),
    t("Cough / cold", "खांसी-जुकाम होने पर", "Khansi-zukam hone par"),
  ];
  const prnLimitOptions = [
    t("At most once a day", "दिन में अधिकतम एक बार", "Din mein adhiktam ek baar"),
    t("At most twice a day", "दिन में अधिकतम दो बार", "Din mein adhiktam do baar"),
    t("At most 3 times a day", "दिन में अधिकतम तीन बार", "Din mein adhiktam teen baar"),
    t("Minimum 6 hours apart", "कम से कम 6 घंटे के अंतर पर", "Kam se kam 6 ghante ke baad"),
  ];
  return (
    <section id={row.id} className={"panel medicine-editor " + styles.compact}>
      <div className="medicine-title">
        <Marker number={number} language={language} />
        <h2>{row.name || t("Unidentified package")}</h2>
        {row.strength && <strong>{row.strength}</strong>}
        <span className={styles.shapeVerified} title={shapeLabel(number, language)}>
          ✓ {t("Shape verified", "आकार जाँचा गया", "Shape verify hua")}
        </span>
      </div>
      <div className={styles.chips}>
        {row.occurrences.map((d, i) => (
          <span key={i}>
            {d.time || timing[d.when]} · {d.amount}{" "}
            {d.unit ? unitLabels[d.unit] : t("Not specified")}
          </span>
        ))}
        <span>{foodLabels[row.food]}</span>
        {evidence.corrections.length > 0 && (
          <span>
            {t("Corrections")} · {evidence.corrections.length}
          </span>
        )}
        <span>{t("Duration")} · {row.days ? row.days+" "+t("days") : t("Not specified")}</span>
      </div>
      <button
        type="button"
        className="secondary"
        aria-expanded={expanded}
        onClick={toggle}
      >
        {blockers > 0 && <AlertCircle size={16} />} {t("Edit medicine")}{" "}
        {number}
        {blockers > 0 && " · " + blockers}
      </button>
      <ReviewPhoto
        draftId={draftId}
        revision={revision}
        row={row}
        number={number}
        language={language}
        disabled={disabled}
        edit={edit}
      />
      {expanded && (
        <div className={styles.fields}>
          <details>
            <summary>{t("Source and corrections")}</summary>
            <blockquote>{evidence.quote}</blockquote>
          </details>
          {[...evidence.warnings, ...evidence.corrections].map((s, i) => (
            <p key={i} className="notice">
              {translatedMessage(language, s)}
            </p>
          ))}
          {(!row.name || hasIdentityConflict(evidence)) && field("name")}
          {hasIdentityConflict(evidence) && (
            <div className={styles.blockerBox}>
              {row.name && (
                <div className={styles.quick}>
                  <span>{t("Checked package", "जाँचा गया नाम", "Check kiya naam")}</span>
                  <button
                    type="button"
                    aria-pressed={row.confirmedName?.trim() === row.name.trim()}
                    onClick={() =>
                      edit({ confirmedName: row.name, matched: false }, false)
                    }
                  >
                    ✓ {row.name}
                  </button>
                  {altName && altName.toLowerCase() !== row.name.toLowerCase() && (
                    <button
                      type="button"
                      aria-pressed={row.confirmedName?.trim() === altName}
                      onClick={() =>
                        edit({ name: altName, confirmedName: altName, matched: false })
                      }
                    >
                      {t("Switch to", "यह नाम चुनें", "Yeh naam chunein")}: {altName}
                    </button>
                  )}
                </div>
              )}
              <label>
                {t("Re-enter the checked package name to resolve the conflict")}
                <input
                  value={row.confirmedName || ""}
                  maxLength={160}
                  onChange={(e) =>
                    edit({ confirmedName: e.target.value, matched: false }, false)
                  }
                />
              </label>
            </div>
          )}
          {row.occurrences.map((d, i) => {
            const needsClock = d.when === "clock" && !clockPattern.test(d.time);
            if (d.amount && d.unit && d.when && !needsClock) return null;
            return (
              <div key={i} className={styles.blockerBox}>
                <strong>
                  {t("Dose")} {i + 1}
                </strong>
                {(!d.amount || !d.unit) && (
                  <>
                    <div className={styles.quick}>
                      {["1/2", "1", "2"].map((amount) => (
                        <button
                          type="button"
                          key={amount}
                          aria-pressed={d.amount === amount && Boolean(d.unit)}
                          onClick={() =>
                            dose(i, { amount, unit: d.unit || "tablet" })
                          }
                        >
                          {amount} {unitLabels[d.unit || "tablet"]}
                        </button>
                      ))}
                      {["5", "10"].map((amount) => (
                        <button
                          type="button"
                          key={amount}
                          aria-pressed={d.amount === amount}
                          onClick={() => dose(i, { amount })}
                        >
                          {amount}
                        </button>
                      ))}
                      {units.map((u) => (
                        <button
                          type="button"
                          key={u}
                          aria-pressed={d.unit === u}
                          onClick={() => dose(i, { unit: u })}
                        >
                          {unitLabels[u]}
                        </button>
                      ))}
                    </div>
                    {!moreOpen && (
                      <div className="field-grid">
                        <label>
                          {t("Amount")}
                          <input
                            value={d.amount}
                            maxLength={12}
                            placeholder="1/2"
                            onChange={(e) => dose(i, { amount: e.target.value })}
                          />
                        </label>
                        <label>
                          {t("Unit")}
                          <select
                            value={d.unit}
                            onChange={(e) =>
                              dose(i, { unit: e.target.value as Occurrence["unit"] })
                            }
                          >
                            <option value="">{t("Choose unit")}</option>
                            {units.map((u) => (
                              <option key={u} value={u}>
                                {unitLabels[u]}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    )}
                  </>
                )}
                {!d.when && (
                  <div className={styles.quick}>
                    {(
                      ["morning", "afternoon", "evening", "night", "clock", "prn"] as const
                    ).map((when) => (
                      <button
                        type="button"
                        key={when}
                        onClick={() => dose(i, { when, time: "" })}
                      >
                        {timing[when]}
                      </button>
                    ))}
                  </div>
                )}
                {needsClock && (
                  <div className={styles.quick}>
                    {["08:00", "14:00", "20:00", "22:00"].map((clockVal) => (
                      <button
                        type="button"
                        key={clockVal}
                        aria-pressed={d.time === clockVal}
                        onClick={() => dose(i, { time: clockVal })}
                      >
                        {clockVal}
                      </button>
                    ))}
                    {!moreOpen && (
                      <label>
                        {t("Local clock time")}
                        <input
                          type="time"
                          value={d.time}
                          onChange={(e) => dose(i, { time: e.target.value })}
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {prnIncomplete && (
            <div className={styles.blockerBox}>
              <div className={styles.quick}>
                <span>{t("As-needed condition")}</span>
                {prnConditionOptions.map((opt) => (
                  <button
                    type="button"
                    key={opt}
                    aria-pressed={row.condition === opt}
                    onClick={() => edit({ condition: opt })}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {field("condition")}
              <div className={styles.quick}>
                <span>{t("Use limit or interval")}</span>
                {prnLimitOptions.map((opt) => (
                  <button
                    type="button"
                    key={opt}
                    aria-pressed={row.limit === opt}
                    onClick={() => edit({ limit: opt })}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {field("limit")}
            </div>
          )}
          <details
            className={styles.more}
            open={moreOpen}
            onToggle={(e) => setMoreOpen(e.currentTarget.open)}
          >
          <summary>{t("Edit schedule and other fields")}</summary>
          <div className={styles.quick}>
            <span>{t("Food rule")}</span>
            {Object.entries(foodLabels).map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={row.food === value}
                onClick={() => edit({ food: value as Medicine["food"] })}
              >
                {label}
              </button>
            ))}
          </div>
          <div className={styles.quick}>
            <span>{t("Duration")}</span>
            {["3", "5", "7", ""].map((days) => (
              <button
                type="button"
                key={days}
                aria-pressed={row.days === days}
                onClick={() => edit({ days })}
              >
                {days ? days + " " + t("days") : foodLabels[""]}
              </button>
            ))}
          </div>
          <fieldset className="dose-fieldset">
            <legend>{t("Schedule and dose")}</legend>
            {row.occurrences.map((d, i) => (
              <div className="occurrence" key={i}>
                <div className={styles.quick}>
                  {(["morning", "afternoon", "evening", "night"] as const).map(
                    (when) => (
                      <button
                        type="button"
                        key={when}
                        aria-pressed={d.when === when}
                        onClick={() => dose(i, { when, time: "" })}
                      >
                        {timing[when]}
                      </button>
                    ),
                  )}
                  {["1/2", "1", "2", ""].map((amount) => (
                    <button
                      type="button"
                      key={amount}
                      aria-label={
                        t("Amount") + " " + (amount || foodLabels[""])
                      }
                      aria-pressed={d.amount === amount}
                      onClick={() => dose(i, { amount })}
                    >
                      {amount || foodLabels[""]}
                    </button>
                  ))}
                </div>
                <label>
                  {t("Timing")}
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
                {d.when && d.when !== "clock" && d.when!=="prn" && <label>{t("Optional reminder time")}<input type="time" value={d.reminderTime || ""} onChange={e=>dose(i,{reminderTime:e.target.value||undefined})}/></label>}
                {d.when === "clock" && (
                  <label>
                    {t("Local clock time")}
                    <input
                      type="time"
                      value={d.time}
                      onChange={(e) => dose(i, { time: e.target.value })}
                    />
                  </label>
                )}
                <label>
                  {t("Amount")}
                  <input
                    value={d.amount}
                    maxLength={12}
                    placeholder="1/2"
                    onChange={(e) => dose(i, { amount: e.target.value })}
                  />
                </label>
                <label>
                  {t("Unit")}
                  <select
                    value={d.unit}
                    onChange={(e) =>
                      dose(i, { unit: e.target.value as Occurrence["unit"] })
                    }
                  >
                    <option value="">{t("Choose unit")}</option>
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
                  aria-label={t("Remove dose") + " " + (i + 1)}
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
              {t("Add another dose")}
            </button>
          </fieldset>
          {(prn || row.condition || row.limit) && !prnIncomplete && (
            <div className="field-grid">
              {field("condition")}
              {field("limit")}
            </div>
          )}
          <details className={styles.more} open={hasExtra ? true : undefined}>
            <summary>{t("Package details, food and duration")}</summary>
            <div className="field-grid">
              {row.name && !hasIdentityConflict(evidence) && field("name")}
              {field("strength")}
            </div>
            <div className="field-grid">
              <label>
                {t("Food rule")}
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
                {t("Duration in days, if stated")}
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
          </details>
          {needsReason && (
            <div className={styles.blockerBox}>
              {field("reason")}
              <div className={styles.quick}>
                <button
                  type="button"
                  onClick={() =>
                    edit(
                      {
                        reason: t(
                          "Checked against the fictional prescription and package.",
                        ),
                      },
                      false,
                    )
                  }
                >
                  {t("Record source comparison")}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    edit(
                      {
                        reason: t(
                          "Confirmed package name, dose and timing.",
                          "पैक का नाम, मात्रा और समय पर्चे से मिलाया।",
                          "Pack ka naam, maatra aur samay parchi se milaaya.",
                        ),
                      },
                      false,
                    )
                  }
                >
                  {t(
                    "Confirmed dose and timing",
                    "मात्रा और समय की पुष्टि की",
                    "Maatra aur samay confirm kiya",
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    edit(
                      {
                        reason: t(
                          "Updated instructions after checking prescription.",
                          "पर्चा देखकर निर्देश पूरे किए।",
                          "Parchi dekhkar nirdesh poore kiye.",
                        ),
                      },
                      false,
                    )
                  }
                >
                  {t(
                    "Updated per prescription",
                    "पर्चे के अनुसार सुधारा",
                    "Parchi ke anusaar sudhaara",
                  )}
                </button>
              </div>
            </div>
          )}
          <div className="row-dictation">
            <DictateButton
              language={language}
              speechLanguage={speechLanguage}
              onActiveChange={onDictationChange}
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
              {t("Dictation field")} · {fieldNames[target]}
            </small>
          </div>
        </div>
      )}
    </section>
  );
}
