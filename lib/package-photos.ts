import sharp from "sharp";
import { AppError } from "./errors";
import { digest, getDb, secret } from "./store";
import type { Draft } from "./domain";
import { identityKey, type PackageIdentity } from "./package-identity";

const limit = 32 * 1024;
export async function preparePackagePhoto(encoded: string) {
  const invalid = () =>
    new AppError(
      422,
      "PHOTO_INVALID",
      "Choose a JPEG, PNG or WebP package photo.",
    );
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length > 60000)
    throw invalid();
  try {
    const input = Buffer.from(encoded, "base64");
    const pipeline = sharp(input, {
      limitInputPixels: 4_000_000,
      failOn: "error",
    });
    const { format, pages } = await pipeline.metadata();
    if (
      !format ||
      !["jpeg", "png", "webp"].includes(format) ||
      (pages && pages > 1)
    )
      throw invalid();
    const output = await pipeline
      .rotate()
      .resize({
        width: 640,
        height: 640,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 65 })
      .toBuffer();
    if (output.byteLength > limit)
      throw new AppError(
        422,
        "PHOTO_LARGE",
        "Crop the package photo or choose a smaller image.",
      );
    return output;
  } catch (e) {
    if (e instanceof AppError) throw e;
    throw invalid();
  }
}
export async function storePhoto(
  draft: Draft,
  owner: string,
  rowId: string,
  identity: PackageIdentity,
  bytes: Buffer,
) {
  const id = secret(),
    db = await getDb();
  const result = await db.execute({
    sql: "INSERT INTO package_photos(id,draft,medicine,identity,owner,bytes,expires) SELECT ?,?,?,?,?,?,? WHERE (SELECT COALESCE(SUM(length(bytes)),0) FROM package_photos) + ? <= ? AND EXISTS (SELECT 1 FROM drafts WHERE id=? AND owner=? AND revision=? AND expires>?)",
    args: [
      id,
      draft.id,
      rowId,
      identityKey(identity),
      digest(owner),
      bytes,
      draft.expiresAt,
      bytes.length,
      16 * 1024 * 1024,
      draft.id,
      digest(owner),
      draft.revision,
      Date.now(),
    ],
  });
  if (!result.rowsAffected)
    throw new AppError(
      409,
      "PHOTO_UNAVAILABLE",
      "Photo storage is full or the review changed. Continue without a photo or reload.",
    );
  return id;
}
export async function readPhoto(id: string, owner: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(id)) return null;
  const db = await getDb();
  const result = await db.execute({
    sql: "SELECT bytes FROM package_photos WHERE id=? AND expires>? AND (published=1 OR owner=?)",
    args: [id, Date.now(), digest(owner)],
  });
  return result.rows.length
    ? new Uint8Array(result.rows[0].bytes as ArrayBuffer)
    : null;
}
