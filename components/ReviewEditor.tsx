"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ClipboardCheck,
  Plus,
  Trash2,
  Save,
  ShieldCheck,
  Send,
  FileText,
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
import { draftRequest } from "@/lib/client";
import { Workspace } from "./Workspace";
import { Marker, PatientCard } from "./PatientCard";
import { DictateButton } from "./Speech";
import { useContacts } from "./ContactContext";

export function ReviewEditor({ initial }: { initial: Draft }) {
  const router = useRouter(),
    contacts = useContacts();
  const [draft, setDraft] = useState(initial),
    [review, setReview] = useState<Review>(() => ({
      ...initial.review!,
      pharmacistPhone: initial.review!.pharmacistPhone || (contacts.draftId===initial.id?contacts.pharmacist:""),
    }));
  const [signed, setSigned] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const extraction = draft.extraction!,
    issues = issuesFor(extraction, review);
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
    setBusy(true);
    setMessage("");
    try {
      let current = draft;
      if (kind !== "publish" && (dirty || kind === "save")) {
        current = await draftRequest("/" + draft.id, "PATCH", {
          revision: current.revision,
          review,
        });
        setDraft(current);
        setReview(current.review!);
      }
      if (kind === "verify") {
        if (!signed)
          throw new Error(
            "Confirm that you checked the fictional prescription, packages and Hindi preview.",
          );
        current = await draftRequest("/" + draft.id + "/verify", "POST", {
          revision: current.revision,
          assertedDemoReview: true,
        });
        setDraft(current);
        setMessage("Review verified. You can publish this version.");
      } else if (kind === "publish") {
        await draftRequest("/" + draft.id + "/publish", "POST", {
          revision: current.revision,
        });
        router.push("/bhejo/" + draft.id);
      } else setMessage("Review saved.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Workspace
      step={1}
      title="Check each medicine"
      intro="Compare each package with the fictional prescription. Review the exact Hindi wording before publishing."
    >
      <div className="review-layout">
        <div className="stack">
          <section className="panel">
            <span className="mode-label">
              {extraction.mode === "demo" ? "Demo Mode" : "Live Gemini"}
            </span>
            <h2>
              <FileText size={22} /> Original transcript
            </h2>
            <blockquote>{draft.transcript}</blockquote>
            <Link href={"/?draft=" + draft.id}>Edit transcript in BOLO</Link>
          </section>
          {review.rows.map((row, i) => (
            <MedicineEditor
              key={row.id}
              row={row}
              number={i + 1}
              evidence={extraction.evidence[i]}
              edit={(patch, clinical) => edit(i, patch, clinical)}
            />
          ))}
          <section className="panel">
            <h2>Patient-language preview</h2>
            <p>Read the wording for every dose before signing.</p>
            <PatientCard card={makeCard(review, extraction.mode, 0)} preview />
          </section>
        </div>
        <aside className="panel review-side">
          <div className="panel-title">
            <span className="tile">
              <ClipboardCheck />
            </span>
            <h2>Review status</h2>
          </div>
          {issues.length ? (
            <>
              <h3 className="warn">
                <AlertCircle size={18} />
                {issues.length} item{issues.length === 1 ? "" : "s"} to check
              </h3>
              <ul className="issue-list">
                {issues.map((x, i) => (
                  <li key={i}>
                    <a href={"#" + x.id}>{x.message}</a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="ok">All required fields are complete.</p>
          )}
          <details className="contacts">
            <summary>Pharmacist contact</summary>
            <label>
              Callback number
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
              />{" "}
              Show this number on the patient card.
            </label>
          </details>
          <label className="check-label">
            <input
              type="checkbox"
              checked={signed}
              onChange={(e) => setSigned(e.target.checked)}
            />{" "}
            I checked the dummy packages, fictional prescription and Hindi
            preview.
          </label>
          <small>
            This records a simulated review. It does not establish a
            professional credential.
          </small>
          <div className="stack actions">
            <button
              className="secondary"
              disabled={busy}
              onClick={() => action("save")}
            >
              <Save size={17} /> Save edits
            </button>
            {draft.state === "VERIFIED" && !dirty ? (
              <button
                className="primary"
                disabled={busy}
                onClick={() => action("publish")}
              >
                <Send size={17} /> Publish card
              </button>
            ) : (
              <button
                className="primary"
                disabled={busy}
                onClick={() => action("verify")}
              >
                <ShieldCheck size={17} /> Verify review
              </button>
            )}
          </div>
          {message && (
            <p className="status" role="status">
              {message}
            </p>
          )}
        </aside>
      </div>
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
  evidence,
  edit,
}: {
  row: Medicine;
  number: number;
  evidence: NonNullable<Draft["extraction"]>["evidence"][number];
  edit: (p: Partial<Medicine>, clinical?: boolean) => void;
}) {
  const [target, setTarget] = useState<EditableText>("reason");
  function dose(index: number, patch: Partial<Occurrence>) {
    edit({
      occurrences: row.occurrences.map((d, i) =>
        i === index ? { ...d, ...patch } : d,
      ),
    });
  }
  function field(key: EditableText, label: string) {
    return (
      <label>
        {label}
        <input
          value={row[key]}
          maxLength={key === "notes" || key === "reason" ? 240 : 160}
          onFocus={() => setTarget(key)}
          onChange={(e) => edit({ [key]: e.target.value }, key !== "reason")}
        />
      </label>
    );
  }
  return (
    <section className="panel medicine-editor" id={row.id}>
      <div className="medicine-title">
        <Marker number={number} />
        <h2>{row.name || "Unidentified package"}</h2>
      </div>
      <blockquote>{evidence.quote}</blockquote>
      {[...evidence.warnings, ...evidence.corrections].map((s, i) => (
        <p key={i} className="notice">
          {s}
        </p>
      ))}
      <div className="field-grid">
        {field("name", "Package name")}
        {field("strength", "Strength, if stated")}
      </div>
      {hasIdentityConflict(evidence) && (
        <label>
          Re-enter the resolved package name after checking both sources
          <input
            value={row.confirmedName || ""}
            onChange={(e) =>
              edit({ confirmedName: e.target.value, matched: false }, false)
            }
            maxLength={160}
          />
        </label>
      )}
      <fieldset className="dose-fieldset">
        <legend>Schedule & dose</legend>
        {row.occurrences.map((d, i) => (
          <div className="occurrence" key={i}>
            <label>
              Timing
              <select
                value={d.when}
                onChange={(e) =>
                  dose(i, {
                    when: e.target.value as Occurrence["when"],
                    time: "",
                  })
                }
              >
                <option value="">Choose timing</option>
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="night">Night</option>
                <option value="clock">Exact local time</option>
                <option value="prn">As needed</option>
              </select>
            </label>
            {d.when === "clock" && (
              <label>
                Local clock time
                <input
                  type="time"
                  value={d.time}
                  onChange={(e) => dose(i, { time: e.target.value })}
                />
              </label>
            )}
            <label>
              Amount
              <input
                value={d.amount}
                maxLength={12}
                placeholder="e.g. 1/2"
                onChange={(e) => dose(i, { amount: e.target.value })}
              />
            </label>
            <label>
              Unit
              <select
                value={d.unit}
                onChange={(e) =>
                  dose(i, { unit: e.target.value as Occurrence["unit"] })
                }
              >
                <option value="">Choose unit</option>
                {units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="icon-button"
              aria-label={"Remove dose " + (i + 1)}
              onClick={() =>
                edit({ occurrences: row.occurrences.filter((_, j) => i !== j) })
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
          <Plus size={16} /> Add another dose
        </button>
      </fieldset>
      {row.occurrences.some((d) => d.when === "prn") && (
        <div className="field-grid">
          {field("condition", "As-needed condition · Hindi")}
          {field("limit", "Use limit or interval · Hindi")}
        </div>
      )}
      <div className="field-grid">
        <label>
          Food rule
          <select
            value={row.food}
            onChange={(e) => edit({ food: e.target.value as Medicine["food"] })}
          >
            <option value="">Unstated</option>
            <option value="empty_stomach">Empty stomach</option>
            <option value="before_food">Before food</option>
            <option value="with_food">With food</option>
            <option value="after_food">After food</option>
          </select>
        </label>
        <label>
          Duration in days, if stated
          <input
            value={row.days}
            maxLength={4}
            inputMode="numeric"
            onChange={(e) => edit({ days: e.target.value })}
          />
        </label>
      </div>
      {field("notes", "Additional patient instructions · Hindi")}
      {field("reason", "What did you confirm or correct?")}
      <div className="row-dictation">
        <DictateButton
          onWords={(w) =>
            edit(
              { [target]: [row[target], w].filter(Boolean).join(" ") },
              target !== "reason",
            )
          }
        />
        <small>Dictation field · {target}</small>
      </div>
      <label className="check-label">
        <input
          type="checkbox"
          checked={row.matched}
          onChange={(e) => edit({ matched: e.target.checked }, false)}
        />{" "}
        I matched this package and checked every dose and instruction.
      </label>
    </section>
  );
}
