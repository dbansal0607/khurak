# Data and API contracts · implemented release

The extraction endpoint accepts `{ revision, mode: "local" }`. It uses the same owner, revision and review state machine as `demo` and `gemini`. `422 LOCAL_CLARIFY` leaves the saved transcript intact. Private evidence may include `expectedFrequency` and `identityConflict`. The server enforces both at verification and publication.

Draft creation and transcript replacement accept an optional `language` of `hi`, `en` or `hinglish`. A new draft defaults to Hindi. Replacing a transcript clears its extraction and approval. Published JSON carries the reviewed locale, a publication timestamp and each medicine’s reviewed duration in days (empty when unspecified). Previous `hi-IN` cards remain readable. A verified legacy draft can publish after the server compares its original snapshot to an equivalent Hindi projection. Existing records keep their original format. Startup creates the additional package_photos table idempotently.

The shared Zod schemas, TypeScript types and public-card projection live in [lib/domain.ts](../lib/domain.ts). All timestamps in this implementation are UTC Unix **milliseconds**. Revisions start at one and increase on persistent updates. Clinical data is fictional.

**November repair.** The browser now preserves HTTP status, machine-readable error code and Retry-After. A fixed-window 429 from Khurak reports the remaining seconds for that specific bucket. Custom local extraction allows 60 attempts per owner per ten-minute window. Gemini keeps its separate owner and global limits. Local grammar supports evening as an independent named period, timing-first clauses and unresolved unfamiliar package names. Bare numeric label suffixes remain literal.

## Batch approval and course dates

`POST /api/drafts/[id]/confirm` accepts the current revision, the review and an explicit batch assertion. The server checks row identity, completeness, photo association and revision and atomically writes the signed projection and its seven-day card. Replaying the same signed revision returns its published card. The separate save, verify and publish routes remain available. Optional `courseStart` is a validated calendar date; `reminderTime` is an independently reviewed local clock for a named period. Both remain absent when unspecified.

## Package photos and languages

Draft create and transcript updates accept `interfaceLanguage`, `speechLanguage` and `language` (patient display). All use the same three language codes. Old drafts follow their saved patient language.

An owner sends a same-origin POST to `/api/package-photos` with action, draftId, revision, rowId and reviewed identity. Lookup returns provisional licensed candidates. Upload accepts bounded base64, decodes and re-encodes the image, and returns a random ID. CHECK submits only a photo kind and ID with its review. Verification resolves it against the exact reviewed identity. Before publication only the owner can read an upload at `/api/package-photos/[id]`. The published photo URL acts as a bearer capability until expiry. Version 2 patient projections include a confirmed photo when present, structured food text and per-occurrence quantity for printing. A failed optional lookup or upload leaves the prescription intact.

## Four records with different readers

| Record | Contents and visibility |
|---|---|
| Transcript | The exact BOLO field, up to 4,000 characters. Only the owning editor can read or edit it. |
| Extracted draft | One to six candidate medicines, or zero for an unidentifiable example. Each candidate has a stable private ID, original source quote, corrections and review warnings. Extraction records its mode. The server checks Gemini's per-occurrence quotes. |
| Reviewed instructions | The source records plus reviewed medicine fields, package matches, change reasons, optional consented pharmacist contact and exact patient-language preview. A verified revision freezes this preview privately. |
| Published card | Version of the approved patient wording fixed at publication. Contains the reviewed locale, extraction mode, package numbers, names, strengths, occurrence texts, optional callback and expiry. The public response omits transcript, evidence, review reasons and editor credentials. |

A medicine keeps one numbered shape across every occurrence and has one printed label. Each occurrence has its own timing choice, local clock value when applicable, amount and unit. For example the fictional Demo A row contains one tablet at 08:30 and half a tablet at 20:15. Changing the second time or amount changes only that occurrence. Exact times use local 24-hour HH:mm and are displayed without timezone conversion. As-needed use has one occurrence plus checked patient-language condition and limit.

Missing fields remain empty during review. Required values, supported units, distinct times, positive quantities and matched packages are checked again on the server at verification and publication. A supplied quote is evidence for comparison with the fictional prescription. Human review must resolve ambiguity. [Verification rules](SAFETY_AND_VERIFICATION.md)

## Persistence and retention

One libSQL repository serves the local SQLite file and remote Turso primary. Its idempotent v1 DDL is executed on first database access. The schema and guarded transactions are in [lib/store.ts](../lib/store.ts).

| Table | Stored columns |
|---|---|
| `drafts` | `id` primary key, owner capability digest, revision, indexed expiry and private JSON including sign-off |
| `cards` | 256-bit random base64url token as primary key, unique source draft ID, indexed expiry and immutable public JSON |
| `care_pairs` | Hashed admin, invitation and reader capabilities, associated card and expiry. Acceptance consumes the invitation. |
| `care_events` | Pair and occurrence form the primary key, with due epoch, requested/displayed/cancelled state and expiry. |
| `buckets` | Windowed quota key, charged units, indexed expiry |

Drafts expire seven days from creation. Cards expire seven days from publication independently of drafts. Opening, saving, verifying, printing and replaying do not extend either clock. The server filters by expiry at access time and periodically purges expired rows during database access. The card token is held in storage so a publisher can recover the same URL after a lost response. Database access grants access to those URLs.

## HTTP routes

Editor mutation requests use JSON from the configured app origin, with a 64 KiB limit. Private routes require a matching HTTP-only owner cookie. In this table, `d` stands for `/api/drafts/{id}`. Successful editor responses contain the current private draft, including revision and state.

| Method and route | Request and behavior |
|---|---|
| POST /api/drafts | `{transcript:string, language?:"hi"|"en"|"hinglish"}` → 201 DRAFT and owner cookie. |
| GET d | Return the private, unexpired draft to its owner. |
| PATCH d | Exactly `{revision, transcript, language?}` or `{revision, review}`. Replacing the transcript discards extraction and sign-off. A saved review returns to NEEDS_REVIEW. Published drafts cannot be edited. |
| POST d/extract | `{revision, mode:"demo" | "local" | "gemini"}`. DRAFT only. A validated result enters NEEDS_REVIEW. Unavailable providers and unknown fixtures preserve the original input. |
| POST d/confirm | Current revision, checked review and explicit assertion. Validates and publishes the frozen batch in one revision-guarded write. |
| POST /api/caregiver | Same-origin JSON. Actions are invite, accept, status, request, clear, inbox, receipt and revoke. Each uses its designated capability. Responses are private and uncached. |
| POST d/verify | `{revision, assertedDemoReview:true}`. Require the saved review to pass every current rule and persist the approved preview. |
| POST d/publish | `{revision}`. Recheck the matching verified review and atomically write the card and updated draft using the same guarded revision. Exactly one token per source draft. Authorized retries recover that token. |
| GET /c/{token} | Server-rendered public HTML for an unexpired card. Unknown and expired tokens produce the same unavailable page. |
| POST /api/card-audio | Optional. `{token,number,occurrence}` selects a one-based package number and zero-based instruction index. Derive actual spoken text from the frozen card. Return no-store WAV audio. Enforce per-card and global character limits. |
| GET /api/health | 200 with `ready:true` after a successful database check. Storage failure produces 503. |

Editor errors use `{error:{code,message}}`. Return 400 for invalid JSON or shape, 403 for invalid request origin, 404 for unavailable or unauthorized records, 409 for a stale revision or invalid state, 413 for an oversized body, 422 for unresolved review or unsupported input, 429 for rate limits, 502 for invalid provider output, 503 for unavailable providers/storage and 504 for a Gemini deadline. The web UI retains the transcript after a failed extraction. [HTTP handlers](../app/api/drafts/[[...segments]]/route.ts)

## Device-local journal

Completion stays on the device. The caregiver endpoint receives a minimal upcoming event or cancellation only after pairing. New cards include `createdAt` and each medicine’s `days` beside its public instructions. The patient route supplies a separate pseudonymous storage key derived from the bearer token. Browser storage is scoped by expiry, that key, local calendar date, medicine number and occurrence index. Checkmarks store timestamps. Preferences store opt-in, cadence and notification permission choice. The same journal holds acknowledgement, snooze deadlines and alert receipt keys. [Timing and state transitions](REMINDERS.md) Private editor previews and older cards have no active journal controls.
