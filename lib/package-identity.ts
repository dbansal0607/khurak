import { z } from "zod";
const field = z.string().trim().max(160);
export const identitySchema = z.strictObject({
  name: field,
  strength: field,
  formulation: field,
  manufacturer: field.optional(),
  variant: field.optional(),
  packageType: field.optional(),
});
export type PackageIdentity = z.infer<typeof identitySchema>;
export function packageIdentity(row: {
  name: string;
  strength: string;
  formulation?: string;
  manufacturer?: string;
  variant?: string;
  packageType?: string;
  occurrences?: readonly { unit: string }[];
}): PackageIdentity {
  const units = new Set(
    row.occurrences?.map((item) => item.unit).filter(Boolean),
  );
  const [unit] = units;
  const statedForm =
    units.size === 1 && (unit === "tablet" || unit === "capsule") ? unit : "";
  return {
    name: row.name.trim(),
    strength: row.strength.trim(),
    formulation: row.formulation?.trim() ?? statedForm,
    manufacturer: row.manufacturer?.trim() || "",
    variant: row.variant?.trim() || "",
    packageType: row.packageType?.trim() || "",
  };
}
export function identityKey(row: Parameters<typeof packageIdentity>[0]) {
  return JSON.stringify(packageIdentity(row));
}
