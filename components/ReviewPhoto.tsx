"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, Image as PhotoIcon } from "lucide-react";
import type { Medicine } from "@/lib/domain";
import { identityKey, packageIdentity } from "@/lib/package-identity";
import type { ReferencePhoto } from "@/lib/reference-catalog";
import type { Language } from "@/lib/language";
import { ui } from "@/lib/ui-copy";
import {
  inferPackageForm,
  PackageFormVisual,
  type PackageForm,
} from "./PackageFormVisual";
import { patientCopy } from "./patient-copy";
import styles from "./ReviewEditor.module.css";

async function resizePhoto(file: File): Promise<string> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8 * 1024 * 1024
  )
    throw Error("photo");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(
      1,
      640 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("canvas");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.74, 0.55, 0.34]) {
      const data = canvas.toDataURL("image/jpeg", quality).split(",")[1];
      if (data.length < 60000) return data;
    }
    throw Error("size");
  } finally {
    URL.revokeObjectURL(url);
  }
}
type Props = {
  draftId: string;
  revision: number;
  row: Medicine;
  number?: number;
  language: Language;
  disabled?: boolean;
  edit: (patch: Partial<Medicine>, clinical?: boolean) => void;
};
export function ReviewPhoto({
  draftId,
  revision,
  row,
  number = 1,
  language,
  disabled = false,
  edit,
}: Props) {
  const t = ui(language);
  const key = identityKey(row);
  const current = useRef(key);
  current.current = key;
  const fetchedKey = useRef("");
  const [ignored, setIgnored] = useState<string[]>([]);
  const [imageIndex, setImageIndex] = useState(0);
  const [matches, setMatches] = useState<ReferencePhoto[]>([]);
  const [phase, setPhase] = useState<"idle" | "search" | "ready" | "offline">(
    "idle",
  );
  const [upload, setUpload] = useState<"idle" | "working" | "error">("idle");
  const file = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null);
  const [failedSrc, setFailedSrc] = useState<string[]>([]);
  useEffect(() => {
    if (fetchedKey.current !== key) {
      fetchedKey.current = "";
      setIgnored([]);
      setImageIndex(0);
      setMatches([]);
      setFailedSrc([]);
      setUpload("idle");
    }
    if (!row.name) {
      setPhase("idle");
      return;
    }
    if (disabled || fetchedKey.current === key) return;
    const controller = new AbortController();
    setPhase("search");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/package-photos", {
          method: "POST",
          signal: controller.signal,
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "lookup",
            draftId,
            revision,
            rowId: row.id,
            identity: JSON.parse(key),
          }),
        });
        if (!res.ok) throw Error("lookup");
        const data = await res.json();
        if (!controller.signal.aborted) {
          fetchedKey.current = key;
          setMatches(data.candidates);
          setPhase("ready");
        }
      } catch {
        if (!controller.signal.aborted) setPhase("offline");
      }
    }, 280);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, row.name, row.id, draftId, revision, disabled]);
  async function actual(selected?: File) {
    if (!selected) return;
    setUpload("working");
    try {
      const encoded = await resizePhoto(selected);
      const res = await fetch("/api/package-photos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "upload",
          draftId,
          revision,
          rowId: row.id,
          identity: packageIdentity(row),
          encoded,
        }),
      });
      if (!res.ok) throw Error("upload");
      const { id } = await res.json();
      if (current.current === key) {
        edit({ photoChoice: { kind: "actual", id } }, false);
        setUpload("idle");
      }
    } catch {
      if (current.current === key) setUpload("error");
    }
  }
  const confirmed = row.photoChoice;
  const usable = matches.filter(
    (p) => !ignored.includes(p.id) && !failedSrc.includes(p.id),
  );
  const shown =
    usable.find((p) => p.id === confirmed?.id) ??
    usable[imageIndex % Math.max(1, usable.length)];
  const activeForm = inferPackageForm(row);
  const formChoices: readonly [PackageForm, string, "tabletStrip" | "capsuleStrip" | "syrupBottle" | "dropperBottle"][] = [
    ["tablet", "tablet", "tabletStrip"],
    ["capsule", "capsule", "capsuleStrip"],
    ["ml", "syrup", "syrupBottle"],
    ["drop", "drops", "dropperBottle"],
  ];
  return (
    <div className={styles.photos}>
      <div>
        <PhotoIcon size={17} aria-hidden="true" />{" "}
        <strong>{t("Package photo")}</strong> ·{" "}
        <span role="status">
          {confirmed
            ? t("Confirmed")
            : phase === "search"
              ? t("Searching…")
              : phase === "offline"
                ? t("Lookup unavailable")
                : usable.length
                  ? t("Suggested reference")
                  : t("Photo unavailable")}
        </span>
      </div>
      {!confirmed && !usable.length && (
        <div className={styles.formPreview}>
          <div className={styles.formArt}>
            <PackageFormVisual
              form={activeForm}
              number={number}
              label={
                patientCopy(
                  language,
                  formChoices.find(([k]) => k === activeForm)![2],
                ) +
                " · " +
                row.name
              }
            />
          </div>
          <div className={styles.quick}>
            {formChoices.map(([form, val, copyKey]) => (
              <button
                key={form}
                type="button"
                aria-pressed={activeForm === form}
                onClick={() => edit({ formulation: val, photoChoice: undefined })}
              >
                {patientCopy(language, copyKey)}
              </button>
            ))}
          </div>
        </div>
      )}
      {(shown && confirmed?.kind!=="actual" ? [shown] : []).map((p) => (
        <figure key={p.id}>
          {!failedSrc.includes(p.id) && (
            <img
              src={p.imageUrl}
              referrerPolicy="no-referrer"
              alt={p.caption}
              width={136}
              height={96}
              onError={() => setFailedSrc((prev) => [...prev, p.id])}
            />
          )}
          <figcaption>
            <a href={p.sourceUrl} target="_blank" rel="noreferrer">
              {p.sourceName}
            </a>{" "}
            · {p.credit} ·{" "}
            <a href={p.licenseUrl} target="_blank" rel="noreferrer">
              {p.license}
            </a>
          </figcaption>
          <button
            type="button"
            className="secondary"
            disabled={failedSrc.includes(p.id) || confirmed?.id === p.id}
            onClick={() =>
              edit({ photoChoice: { kind: "reference", id: p.id } }, false)
            }
          >
            {t("Confirm image")}
          </button>
          {!confirmed && <button type="button" className="text-button" onClick={()=>setIgnored(prev=>[...prev,p.id])}>{t("Skip this image")}</button>}
          {!confirmed && usable.length>1 && <button type="button" className="text-button" onClick={()=>setImageIndex(i=>i+1)}>{t("Choose another")}</button>}
        </figure>
      ))}
      {confirmed?.kind === "actual" && (
        <img
          width={136}
          height={96}
          src={"/api/package-photos/" + confirmed.id}
          alt={t("Actual package photo")}
        />
      )}
      {confirmed && (
        <button
          type="button"
          className="text-button"
          onClick={() => edit({ photoChoice: undefined }, false)}
        >
          {t("Remove photo")}
        </button>
      )}
      <details>
        <summary>{t("Photo options and product details")}</summary>
        <p>
          {t(
            "For an exact reference, check the label strength, form and variant. You can also add a photo of this actual package.",
          )}
        </p>
        <div className="field-grid">
          {(
            [
              ["strength", t("Label strength")],
              ["formulation", t("Formulation")],
              ["variant", t("Variant")],
              ["manufacturer", t("Manufacturer")],
              ["packageType", t("Package type")],
            ] as const
          ).map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                value={
                  k === "formulation"
                    ? packageIdentity(row).formulation
                    : row[k] || ""
                }
                maxLength={160}
                onChange={(e) =>
                  edit({ [k]: e.target.value, photoChoice: undefined })
                }
              />
            </label>
          ))}
        </div>
        <input
          ref={file}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            void actual(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={camera}
          type="file"
          hidden
          capture="environment"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            void actual(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          className="secondary"
          disabled={upload === "working"}
          onClick={() => file.current?.click()}
        >
          {t("Upload actual package photo")}
        </button>
        <button
          type="button"
          className="secondary"
          disabled={upload === "working"}
          onClick={() => camera.current?.click()}
        >
          <Camera size={16} />
          {t("Take photo")}
        </button>
        {upload !== "idle" && (
          <p role="status">
            {upload === "working"
              ? t("Saving photo…")
              : t(
                  "Could not save the photo. Try a smaller JPEG, PNG or WebP, or continue without it.",
                )}
          </p>
        )}
      </details>
    </div>
  );
}
