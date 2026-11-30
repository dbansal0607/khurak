"use client";
import { useState } from "react";
import { ImageOff } from "lucide-react";
import type { PatientMedicine } from "@/lib/domain";
import type { Language } from "@/lib/language";
import { patientCopy } from "./patient-copy";
import styles from "./Wallet.module.css";

export function PackagePhoto({
  medicine,
  language,
}: {
  medicine: PatientMedicine;
  language: Language;
}) {
  const { photo } = medicine;
  const [unavailable, setUnavailable] = useState("");
  if (!photo || unavailable === photo.src)
    return (
      <p className={styles.photoMissing}>
        <ImageOff size={17} aria-hidden="true" />
        {patientCopy(language, "photoMissing")}
      </p>
    );
  const kind = patientCopy(
    language,
    photo.kind === "reference" ? "reference" : "actual",
  );
  return (
    <figure className={styles.photo}>
      <img
        src={photo.src}
        alt={kind + " · " + medicine.name + " " + medicine.strength}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setUnavailable(photo.src)}
      />
      <figcaption>
        <strong>{kind}</strong>
        {!!photo.sourceUrl && (
          <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
            {patientCopy(language, "source")}
          </a>
        )}
        {photo.credit && <span>{photo.credit}</span>}
        {photo.license &&
          (photo.licenseUrl ? (
            <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
              {photo.license}
            </a>
          ) : (
            <span>{photo.license}</span>
          ))}
      </figcaption>
    </figure>
  );
}
