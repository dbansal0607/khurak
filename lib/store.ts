import { isDeepStrictEqual } from "node:util";
import { createClient, type Client } from "@libsql/client";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import {
  WEEK,
  issuesFor,
  makeCard,
  type Card,
  type Draft,
  type Extraction,
  type Review,
} from "./domain";
import { AppError } from "./errors";
import { languageOf, type Language } from "./language";
import { normalizePhone } from "./sharing";
import { identityKey, packageIdentity } from "./package-identity";
import { resolveReference } from "./reference-catalog";

const globalDB = globalThis as typeof globalThis & {
  khurakDb?: Promise<Client>;
  khurakNextPurge?: number;
};
const now = () => Date.now();
const missing = () =>
  new AppError(
    404,
    "UNAVAILABLE",
    "This draft or card is unavailable or has expired.",
  );
const stale = () =>
  new AppError(
    409,
    "STALE_REVISION",
    "This draft changed. Reload the latest version before continuing.",
  );
export const secret = () => randomBytes(32).toString("base64url");
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const sqliteUrl = (filename: string) =>
  "file:" + encodeURIComponent(filename.replaceAll("\\", "/"));
export async function getDb() {
  if (!globalDB.khurakDb)
    globalDB.khurakDb = initialize().catch((e) => {
      delete globalDB.khurakDb;
      throw e;
    });
  const db = await globalDB.khurakDb;
  const timestamp = now();
  if (timestamp >= (globalDB.khurakNextPurge || 0)) {
    globalDB.khurakNextPurge = timestamp + 60000;
    try {
      await db.batch(
        [
          "drafts",
          "cards",
          "buckets",
          "package_photos",
          "care_events",
          "care_pairs",
        ].map((table) => ({
          sql: "DELETE FROM " + table + " WHERE expires <= ?",
          args: [timestamp],
        })),
        "write",
      );
    } catch (error) {
      globalDB.khurakNextPurge = 0;
      throw error;
    }
  }
  return db;
}
async function initialize() {
  const remote = process.env.STORAGE_MODE === "turso";
  if (process.env.RENDER && !remote)
    throw new Error("Render requires Turso storage");
  let db: Client;
  if (remote) {
    if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN)
      throw new Error("Missing hosted storage configuration");
    db = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  } else {
    const directory = path.resolve(process.env.KHURAK_DATA_DIR || ".data");
    mkdirSync(directory, { recursive: true });
    db = createClient({ url: sqliteUrl(path.join(directory, "khurak.db")) });
    await db.execute("PRAGMA journal_mode=WAL");
    await db.execute("PRAGMA busy_timeout=5000");
  }
  await db.batch(
    [
      "CREATE TABLE IF NOT EXISTS drafts (id TEXT PRIMARY KEY, owner TEXT NOT NULL, revision INTEGER NOT NULL, expires INTEGER NOT NULL, data TEXT NOT NULL)",
      "CREATE TABLE IF NOT EXISTS cards (token TEXT PRIMARY KEY, source TEXT NOT NULL UNIQUE, expires INTEGER NOT NULL, data TEXT NOT NULL)",
      "CREATE TABLE IF NOT EXISTS buckets (id TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL)",
      "CREATE TABLE IF NOT EXISTS package_photos (id TEXT PRIMARY KEY, draft TEXT NOT NULL, medicine TEXT NOT NULL, identity TEXT NOT NULL, owner TEXT NOT NULL, bytes BLOB NOT NULL, published INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL)",
      "CREATE TABLE IF NOT EXISTS care_pairs (admin TEXT PRIMARY KEY, invite TEXT UNIQUE, reader TEXT UNIQUE, card TEXT NOT NULL, expires INTEGER NOT NULL)",
      "CREATE TABLE IF NOT EXISTS care_events (pair TEXT NOT NULL, id TEXT NOT NULL, due INTEGER NOT NULL, status TEXT NOT NULL, expires INTEGER NOT NULL, PRIMARY KEY(pair,id))",
      "CREATE INDEX IF NOT EXISTS care_events_expiry ON care_events(expires)",
      "CREATE INDEX IF NOT EXISTS care_pairs_expiry ON care_pairs(expires)",
      "CREATE INDEX IF NOT EXISTS package_photos_expiry ON package_photos(expires)",
      "CREATE INDEX IF NOT EXISTS drafts_expiry ON drafts(expires)",
      "CREATE INDEX IF NOT EXISTS cards_expiry ON cards(expires)",
      "CREATE INDEX IF NOT EXISTS buckets_expiry ON buckets(expires)",
    ],
    "write",
  );
  return db;
}
export async function quota(
  scope: string,
  subject: string,
  max: number,
  windowMs: number,
  units = 1,
) {
  const db = await getDb(),
    timestamp = now();
  const start = Math.floor(timestamp / windowMs) * windowMs;
  const result = await db.execute({
    sql: "INSERT INTO buckets(id,hits,expires) SELECT ?,?,? WHERE ? <= ? ON CONFLICT(id) DO UPDATE SET hits=hits+excluded.hits WHERE hits <= ? RETURNING hits",
    args: [
      scope + ":" + digest(subject) + ":" + start,
      units,
      start + windowMs,
      units,
      max,
      max - units,
    ],
  });
  if (!result.rows.length)
    throw new AppError(
      429,
      "RATE_LIMIT",
      "Request limit reached. Please try again later.",
      Math.max(1, Math.ceil((start + windowMs - timestamp) / 1000)),
    );
}
export async function createDraft(
  owner: string,
  transcript: string,
  language: Language = "hi",
  interfaceLanguage = language,
  speechLanguage = interfaceLanguage,
): Promise<Draft> {
  const db = await getDb(),
    timestamp = now();
  const draft: Draft = {
    id: randomUUID(),
    language,
    interfaceLanguage,
    speechLanguage,
    revision: 1,
    state: "DRAFT",
    transcript,
    extraction: null,
    review: null,
    verified: null,
    cardToken: null,
    expiresAt: timestamp + WEEK,
  };
  await db.execute({
    sql: "INSERT INTO drafts VALUES(?,?,?,?,?)",
    args: [draft.id, digest(owner), 1, draft.expiresAt, JSON.stringify(draft)],
  });
  return draft;
}
export async function getDraft(id: string, owner = ""): Promise<Draft> {
  const db = await getDb();
  const row = (
    await db.execute({
      sql: "SELECT data FROM drafts WHERE id=? AND owner=? AND expires>?",
      args: [id, digest(owner), now()],
    })
  ).rows[0];
  if (!row) throw missing();
  return JSON.parse(String(row.data));
}
export async function getCard(token: string): Promise<Card | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const db = await getDb();
  const row = (
    await db.execute({
      sql: "SELECT data FROM cards WHERE token=? AND expires>?",
      args: [token, now()],
    })
  ).rows[0];
  return row ? JSON.parse(String(row.data)) : null;
}
export function checkRevision(
  d: Draft,
  rev: number,
  ...states: Draft["state"][]
) {
  if (d.revision !== rev) throw stale();
  if (!states.includes(d.state))
    throw new AppError(
      409,
      "INVALID_STATE",
      "This action is unavailable at the current review step.",
    );
}
async function update(draft: Draft, owner: string, change: Partial<Draft>) {
  const db = await getDb();
  const next = { ...draft, ...change, revision: draft.revision + 1 };
  const result = await db.execute({
    sql: "UPDATE drafts SET revision=?,data=? WHERE id=? AND owner=? AND revision=? AND expires>?",
    args: [
      next.revision,
      JSON.stringify(next),
      draft.id,
      digest(owner),
      draft.revision,
      now(),
    ],
  });
  if (!result.rowsAffected) throw stale();
  return next;
}
export function saveExtraction(d: Draft, owner: string, result: Extraction) {
  return update(d, owner, {
    extraction: result,
    review: { rows: result.rows, pharmacistPhone: "", sharePhone: false },
    state: "NEEDS_REVIEW",
  });
}
export function saveTranscript(
  d: Draft,
  owner: string,
  transcript: string,
  language = languageOf(d.language),
  interfaceLanguage = d.interfaceLanguage ?? language,
  speechLanguage = d.speechLanguage ?? interfaceLanguage,
) {
  return update(d, owner, {
    transcript,
    language,
    interfaceLanguage,
    speechLanguage,
    extraction: null,
    review: null,
    verified: null,
    state: "DRAFT",
  });
}
function normalizedReview(d: Draft, review: Review) {
  if (
    !d.extraction ||
    review.rows.length !== d.extraction.rows.length ||
    review.rows.some((r, i) => r.id !== d.extraction!.rows[i].id)
  ) {
    throw new AppError(
      422,
      "INVALID_ROWS",
      "Medicine identifiers must match the extracted packages.",
    );
  }
  return {
    ...review,
    pharmacistPhone: review.sharePhone
      ? (normalizePhone(review.pharmacistPhone) ?? review.pharmacistPhone)
      : "",
  };
}
export function saveReview(d: Draft, owner: string, review: Review) {
  return update(d, owner, {
    review: normalizedReview(d, review),
    verified: null,
    state: "NEEDS_REVIEW",
  });
}
function requireComplete(d: Draft) {
  if (!d.review || !d.extraction)
    throw new AppError(
      422,
      "REVIEW_BLOCKED",
      "Extract and review the transcript first.",
    );
  const issues = issuesFor(d.extraction, d.review);
  if (issues.length)
    throw new AppError(422, "REVIEW_BLOCKED", issues[0].message);
  return makeCard(d.review, d.extraction.mode, 0, languageOf(d.language));
}
async function approvedPhotos(d: Draft, card: Card) {
  for (const [index, row] of d.review!.rows.entries()) {
    const choice = row.photoChoice;
    if (!choice) continue;
    const invalid = () =>
      new AppError(
        422,
        "PHOTO_MISMATCH",
        "The selected photo no longer matches this package. Remove or confirm it again.",
      );
    if (choice.kind === "reference") {
      const item = resolveReference(packageIdentity(row), choice.id);
      if (!item) throw invalid();
      card.medicines[index].photo = {
        kind: "reference",
        src: item.imageUrl,
        credit: item.credit,
        sourceUrl: item.sourceUrl,
        license: item.license,
        licenseUrl: item.licenseUrl,
      };
    } else {
      const db = await getDb();
      const photo = await db.execute({
        sql: "SELECT id FROM package_photos WHERE id=? AND draft=? AND medicine=? AND identity=? AND expires>?",
        args: [choice.id, d.id, row.id, identityKey(row), now()],
      });
      if (!photo.rows.length) throw invalid();
      card.medicines[index].photo = {
        kind: "actual",
        src: "/api/package-photos/" + choice.id,
        credit: "",
      };
    }
  }
  return card;
}
export function verify(d: Draft, owner: string) {
  const checked = requireComplete(d);
  return approvedPhotos(d, checked).then((verified) =>
    update(d, owner, { state: "VERIFIED", verified }),
  );
}
export async function publish(
  id: string,
  owner: string,
  rev: number,
): Promise<Draft> {
  const d = await getDraft(id, owner);
  if (d.state === "PUBLISHED" && (rev === d.revision - 1 || rev === d.revision))
    return d;
  checkRevision(d, rev, "VERIFIED");
  const checked = await approvedPhotos(d, requireComplete(d));
  if (!d.verified) throw stale();
  // Pre-language snapshots used hi-IN and had no separate duration property.
  let comparisonCard = checked;
  if (!d.verified.projectionVersion) {
    const { projectionVersion, ...oldCard } = checked;
    const keepMeta = Boolean(
      d.verified.medicines[0] &&
        ("formulation" in d.verified.medicines[0] ||
          (d.verified.medicines[0].instructions[0] &&
            "amount" in d.verified.medicines[0].instructions[0])),
    );
    comparisonCard = {
      ...oldCard,
      medicines: checked.medicines.map(
        ({ foodLabel, notes, food, formulation, instructions, ...m }) => ({
          ...m,
          ...(keepMeta && food !== undefined ? { food } : {}),
          ...(keepMeta && formulation !== undefined ? { formulation } : {}),
          instructions: instructions.map(
            ({ quantity, amount, unit, condition, limit, ...line }) => ({
              ...line,
              ...(keepMeta && amount !== undefined ? { amount } : {}),
              ...(keepMeta && unit !== undefined ? { unit } : {}),
              ...(keepMeta && condition !== undefined ? { condition } : {}),
              ...(keepMeta && limit !== undefined ? { limit } : {}),
            }),
          ),
        }),
      ),
    };
  } else if (
    d.verified.medicines[0] &&
    !("formulation" in d.verified.medicines[0]) &&
    !(
      d.verified.medicines[0].instructions[0] &&
      "amount" in d.verified.medicines[0].instructions[0]
    )
  ) {
    comparisonCard = {
      ...checked,
      medicines: checked.medicines.map(
        ({ food, formulation, instructions, ...m }) => ({
          ...m,
          instructions: instructions.map(
            ({ amount, unit, condition, limit, ...line }) => line,
          ),
        }),
      ),
    };
  }
  const comparable =
    d.verified.locale === "hi-IN" && !d.language
      ? {
          ...comparisonCard,
          locale: "hi-IN",
          medicines: comparisonCard.medicines.map(({ days, ...m }) => m),
        }
      : comparisonCard;
  if (!isDeepStrictEqual(JSON.parse(JSON.stringify(comparable)), d.verified))
    throw stale();
  return writePublication(d, owner, checked);
}
export async function confirmReview(
  d: Draft,
  owner: string,
  revision: number,
  input: Review,
) {
  const review = normalizedReview(d, input);
  if (
    d.state === "PUBLISHED" &&
    revision === d.revision - 1 &&
    isDeepStrictEqual(review, d.review)
  )
    return d;
  checkRevision(d, revision, "NEEDS_REVIEW", "VERIFIED");
  const reviewed = { ...d, review };
  const verified = await approvedPhotos(reviewed, requireComplete(reviewed));
  return writePublication({ ...reviewed, verified }, owner, verified);
}
export async function saveHandoff(
  d: Draft,
  owner: string,
  revision: number,
  input: {
    courseStart?: string;
    pharmacistPhone: string;
    sharePhone: boolean;
  },
): Promise<{ draft: Draft; card: Card }> {
  checkRevision(d, revision, "PUBLISHED");
  if (!d.cardToken || !d.review) throw stale();
  if (input.sharePhone && !normalizePhone(input.pharmacistPhone))
    throw new AppError(
      422,
      "REVIEW_BLOCKED",
      "Enter a valid international pharmacist phone number.",
    );
  const cleanPhone = input.sharePhone
    ? normalizePhone(input.pharmacistPhone) || ""
    : "";
  const timestamp = now();
  const db = await getDb();
  const existingRow = (
    await db.execute({
      sql: "SELECT data FROM cards WHERE token=? AND expires>?",
      args: [d.cardToken, timestamp],
    })
  ).rows[0];
  if (!existingRow) throw stale();
  const currentCard = JSON.parse(String(existingRow.data)) as Card;
  const { courseStart: _oldCardStart, ...restCard } = currentCard;
  const nextCard: Card = {
    ...restCard,
    ...(input.courseStart ? { courseStart: input.courseStart } : {}),
    pharmacistPhone: cleanPhone,
  };
  const { courseStart: _oldReviewStart, ...restReview } = d.review;
  const nextReview: Review = {
    ...restReview,
    ...(input.courseStart ? { courseStart: input.courseStart } : {}),
    pharmacistPhone: cleanPhone,
    sharePhone: input.sharePhone,
  };
  let nextVerified = d.verified;
  if (nextVerified) {
    const { courseStart: _oldVStart, ...restV } = nextVerified;
    nextVerified = {
      ...restV,
      ...(input.courseStart ? { courseStart: input.courseStart } : {}),
      pharmacistPhone: cleanPhone,
    };
  }
  const nextDraft: Draft = {
    ...d,
    review: nextReview,
    verified: nextVerified,
    revision: d.revision + 1,
  };
  const ownerKey = digest(owner);
  const result = await db.batch(
    [
      {
        sql: "UPDATE cards SET data=? WHERE token=? AND expires>?",
        args: [JSON.stringify(nextCard), d.cardToken, timestamp],
      },
      {
        sql: "UPDATE drafts SET revision=?,data=? WHERE id=? AND owner=? AND revision=? AND expires>?",
        args: [
          nextDraft.revision,
          JSON.stringify(nextDraft),
          d.id,
          ownerKey,
          d.revision,
          timestamp,
        ],
      },
    ],
    "write",
  );
  if (!result[0].rowsAffected || !result[1].rowsAffected) throw stale();
  return { draft: nextDraft, card: nextCard };
}
async function writePublication(d: Draft, owner: string, checked: Card) {
  const { id, revision: rev } = d,
    db = await getDb();
  const timestamp = now(),
    expires = timestamp + WEEK,
    token = secret();
  const snapshot = { ...checked, createdAt: timestamp, expiresAt: expires };
  const next: Draft = {
    ...d,
    cardToken: token,
    revision: rev + 1,
    state: "PUBLISHED",
  };
  // Both statements observe the same reviewed revision inside one write transaction.
  const guard = " WHERE id=? AND owner=? AND revision=? AND expires>?";
  const condition = [id, digest(owner), rev, timestamp];
  const result = await db.batch(
    [
      {
        sql:
          "INSERT INTO cards(token,source,expires,data) SELECT ?,id,?,? FROM drafts" +
          guard,
        args: [token, expires, JSON.stringify(snapshot), ...condition],
      },
      ...d.review!.rows.flatMap((row) =>
        row.photoChoice?.kind === "actual"
          ? [
              {
                sql:
                  "UPDATE package_photos SET published=1,expires=? WHERE id=? AND draft=? AND medicine=? AND EXISTS(SELECT 1 FROM drafts" +
                  guard +
                  ")",
                args: [expires, row.photoChoice.id, d.id, row.id, ...condition],
              },
            ]
          : [],
      ),
      {
        sql: "UPDATE drafts SET revision=?,data=?" + guard,
        args: [next.revision, JSON.stringify(next), ...condition],
      },
    ],
    "write",
  );
  if (result[0].rowsAffected) return next;
  const winner = await getDraft(id, owner);
  if (
    winner.state === "PUBLISHED" &&
    winner.revision === rev + 1 &&
    isDeepStrictEqual(winner.review, d.review)
  )
    return winner;
  throw stale();
}
