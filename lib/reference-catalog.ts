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

type Provider = {
  resolve(identity: ReferenceIdentity, id: string): ReferencePhoto | null;
  lookup(identity: ReferenceIdentity): Promise<ReferencePhoto[]>;
};
const commons: Provider = {
  resolve(identity, id) {
    return id === reference.id && matches(identity) ? { ...reference } : null;
  },
  async lookup(identity) {
    return matches(identity) && (await checkSource()) ? [{ ...reference }] : [];
  },
};

const researchPhotos = [
  {
    asset: "dolo-650",
    brand: "dolo",
    mg: 650,
    folder: "e8ff7904-d790-408e-aa19-e18dd4fba1f2",
    file: "63f9b02e-9069-4b44-8ef7-c10c99a3fbc4",
    sha: "7a187ed19b870162b294068464e4e6231cf6ad030f1228822f4f2cc556dde040",
  },
  {
    asset: "dolo-650-alt",
    brand: "dolo",
    mg: 650,
    folder: "e8ff7904-d790-408e-aa19-e18dd4fba1f2",
    file: "d601470d-2215-49f7-b104-8e8173e3bf89",
    sha: "7406b1e1cdb3eb6152e9a714772b080ae8e101e274870b1501dc4cc725ef1356",
  },
  {
    asset: "ciplar-10",
    brand: "ciplar",
    mg: 10,
    folder: "f468eab0-bbf7-49c0-85c4-f03873f8611b",
    file: "2272c6e4-d7ef-43e5-b194-3bffbf9c33d0",
    sha: "017aada6dae7f0603434d3f21b404e7bf42f134f6f78f7a1873586ca0c3a08ae",
  },
];
type Pack = (typeof researchPhotos)[number];
function exactPack(identity: ReferenceIdentity, pack: Pack) {
  const name = normalize(identity.name).replaceAll("-", " ");
  const maker = normalize(identity.manufacturer).replaceAll(".", "");
  return (
    [pack.brand, pack.brand + " " + pack.mg].includes(name) &&
    normalize(identity.strength).replace(/\s+/g, "") === pack.mg + "mg" &&
    ["tablet", "tablets"].includes(normalize(identity.formulation)) &&
    !normalize(identity.variant) &&
    (!maker ||
      (pack.brand === "dolo" &&
        ["micro labs limited", "micro labs ltd"].includes(maker))) &&
    ["", "strip", "blister", "blister pack"].includes(
      normalize(identity.packageType),
    )
  );
}
function packPhoto(pack: Pack): ReferencePhoto {
  return {
    id: "pharmassist-" + pack.asset,
    imageUrl: "/references/" + pack.asset + ".webp",
    sourceUrl:
      "https://data.mendeley.com/datasets/zbnhmbbymd/1/files/" + pack.file,
    sourceName: "Pharmassist · Mendeley Data",
    credit:
      "Kapilesh N, Tharaka P, Eesha C, Rekha D and Bhargavi R · resized and converted to WebP",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    caption:
      (pack.brand === "dolo" ? "Dolo" : "Ciplar") +
      " " +
      pack.mg +
      " mg tablets · blister pack",
  };
}
const folders = new Map<
  string,
  { trusted: Set<string>; until: number; pending?: Promise<Set<string>> }
>();
function verifiedFiles(folder: string): Promise<Set<string>> {
  const packs = researchPhotos.filter((p) => p.folder === folder);
  const state = folders.get(folder) ?? {
    trusted: new Set(packs.map((p) => p.file)),
    until: 0,
  };
  folders.set(folder, state);
  if (Date.now() < state.until) return Promise.resolve(state.trusted);
  return (state.pending ??= (async () => {
    try {
      const res = await fetch(
        "https://data.mendeley.com/public-api/datasets/zbnhmbbymd/files?version=1&folder_id=" +
          folder,
        {
          signal: AbortSignal.timeout(1800),
          cache: "no-store",
          headers: { Accept: "application/vnd.mendeley-public-dataset.1+json" },
        },
      );
      if (!res.ok) throw new Error("Source unavailable");
      const records: unknown = await res.json();
      if (!Array.isArray(records))
        throw new Error("Incomplete source metadata");
      state.trusted = new Set(
        packs
          .filter((p) =>
            records.some(
              (r) =>
                r?.id === p.file && r.content_details?.sha256_hash === p.sha,
            ),
          )
          .map((p) => p.file),
      );
      state.until = Date.now() + 3600000;
    } catch {
      state.until = Date.now() + 60000;
    } finally {
      state.pending = undefined;
    }
    return state.trusted;
  })());
}
const pharmassist: Provider = {
  resolve(identity, id) {
    const pack = researchPhotos.find(
      (p) => "pharmassist-" + p.asset === id && exactPack(identity, p),
    );
    return pack ? packPhoto(pack) : null;
  },
  async lookup(identity) {
    const exact = researchPhotos.filter((p) => exactPack(identity, p));
    if (!exact.length) return [];
    const trusted = await verifiedFiles(exact[0].folder);
    return exact.filter((p) => trusted.has(p.file)).map(packPhoto);
  },
};
const providers = [commons, pharmassist];
export function resolveReference(
  identity: ReferenceIdentity,
  id: string,
): ReferencePhoto | null {
  for (const provider of providers) {
    const photo = provider.resolve(identity, id);
    if (photo) return photo;
  }
  return null;
}
export async function lookupReferences(
  identity: ReferenceIdentity,
): Promise<ReferencePhoto[]> {
  return (
    await Promise.all(providers.map((provider) => provider.lookup(identity)))
  ).flat();
}
