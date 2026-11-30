import type { PackageIdentity } from "./package-identity";

export type ReferenceIdentity = Pick<
  PackageIdentity,
  "name" | "strength" | "formulation"
> &
  Partial<Pick<PackageIdentity, "manufacturer" | "variant" | "packageType">>;
export interface ReferencePhoto {
  id: string;
  imageUrl: string;
  sourceUrl: string;
  sourceName: string;
  credit: string;
  license: string;
  licenseUrl: string;
  caption: string;
}

const filename =
  "Favipill_800_-_Favipiravir_Tablets_800_mg_-_Howrah_2023-05-15_9871.jpg";
const reference: ReferencePhoto = {
  id: "commons-favipill-800-9871",
  imageUrl: "/references/favipill-800.webp",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:" + filename,
  sourceName: "Wikimedia Commons",
  credit: "Biswarup Ganguly · resized and converted to WebP",
  license: "CC BY 3.0",
  licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
  caption: "Favipill 800 · favipiravir 800 mg tablets in a blister pack",
};
const normalize = (value: string | undefined) =>
  (value ?? "").trim().normalize("NFKC").toLowerCase().replace(/\s+/g, " ");
function matches(identity: ReferenceIdentity) {
  const name = normalize(identity.name);
  return (
    ["favipill", "favipill 800"].includes(name) &&
    /^800\s*mg$/.test(normalize(identity.strength)) &&
    [
      "tablet",
      "tablets",
      "film-coated tablet",
      "film coated tablet",
      "film-coated tablets",
      "film coated tablets",
    ].includes(normalize(identity.formulation)) &&
    ["", "film-coated", "film coated"].includes(normalize(identity.variant)) &&
    ["", "optimus pharma private limited", "optimus pharma pvt ltd"].includes(
      normalize(identity.manufacturer).replaceAll(".", ""),
    ) &&
    ["", "blister", "blister pack", "strip"].includes(
      normalize(identity.packageType),
    )
  );
}
export function resolveReference(
  identity: ReferenceIdentity,
  id: string,
): ReferencePhoto | null {
  return id === reference.id && matches(identity) ? { ...reference } : null;
}

// A source query contains only the licensed file title. Patient and draft data stay local.
// The shipped derivative remains tied to the licensed revision when Commons is offline.
const sourceDigest = "68b4d8a270ee65259e16fea7238c61681746df43";
let sourceMatches = true;
let nextLookup = 0;
let pending: Promise<boolean> | undefined;
async function checkSource(): Promise<boolean> {
  if (Date.now() < nextLookup) return sourceMatches;
  if (!pending) {
    pending = (async () => {
      const url = new URL("https://commons.wikimedia.org/w/api.php");
      url.search = new URLSearchParams({
        action: "query",
        titles: "File:" + filename,
        prop: "imageinfo",
        iiprop: "sha1",
        format: "json",
        formatversion: "2",
      }).toString();
      try {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(1800),
          headers: {
            "User-Agent": "Khurak/1.0 (https://github.com/dbansal0607/khurak)",
          },
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Source temporarily unavailable");
        const data = await response.json();
        if (!Array.isArray(data.query?.pages))
          throw new Error("Incomplete source metadata");
        const page = data.query.pages[0];
        const hash = page?.imageinfo?.[0]?.sha1;
        sourceMatches =
          hash === sourceDigest ||
          hash === BigInt("0x" + sourceDigest).toString(36);
        nextLookup = Date.now() + 3600000;
      } catch {
        // Reuse the latest trusted decision during a source outage, and retry in one minute.
        nextLookup = Date.now() + 60000;
      } finally {
        pending = undefined;
      }
      return sourceMatches;
    })();
  }
  return pending;
}
export async function lookupReferences(
  identity: ReferenceIdentity,
): Promise<ReferencePhoto[]> {
  if (!matches(identity)) return [];
  return (await checkSource()) ? [{ ...reference }] : [];
}
