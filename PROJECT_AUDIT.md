# Project Audit — Khurak

**Audit date:** 2026-11-30  
**Repository path:** `c:\Users\ayush\Desktop\Scaler\khurak-main`  
**Audit status:** Completed prior to dependency installation, execution, or code modification (Phase 1).

---

## 1. Project Architecture Overview

Khurak is a single-application, server-rendered and client-hydrated **Next.js App Router** prototype for voice-guided medicine package identification and patient handoff (using fictional prescriptions and dummy packages).

### High-level component flow

1. **BOLO (`/`, `app/page.tsx`, `components/Bolo.tsx`)**  
   - Pharmacist workspace step 1. Supports typing, external Windows Wispr Flow insertion, optional browser `SpeechRecognition` (`components/DictateButton.tsx`, `lib/dictation.ts`), and 6 fictional sample fixtures (`lib/samples.ts`).
   - Supports independent selection of interface language, patient card display language, and dictation language (`hi` default, `en`, `hinglish`), persisted in `localStorage` and saved onto the draft record.
   - Supports three extraction modes: **Local rules** (deterministic multilingual parser), **Sample demo** (exact fixture matcher), and **Live Gemini** (optional server-side Gemini `generateContent` JSON schema extraction).
   - Optional patient WhatsApp and pharmacist callback numbers are held in React context (`components/ContactContext.tsx`) in memory until explicitly approved during review.

2. **CHECK (`/check/[id]`, `app/check/[id]/page.tsx`, `components/ReviewEditor.tsx`, `components/ReviewPhoto.tsx`)**  
   - Pharmacist workspace step 2. Displays extracted medicine rows, numbered shape markers (`Circle`/`Triangle`/`Square`/`Diamond`/`Star`/`Hexagon` localized across languages), quoted evidence, warnings, and corrections.
   - Allows editing timing (named periods, 24h local clock, PRN), optional `reminderTime` for named periods, amounts (integers, decimals, fractions like `1/2`), units (`tablet`, `capsule`, `ml`, `drop`), food rules, course duration in days, free-text notes, PRN condition/limit, course start date, pharmacist callback consent, and confirmation/correction reason.
   - Performs debounced package photo lookup against an allowlisted Wikimedia Commons reference (`Favipill 800 mg` tablet, cached + SHA-1 verified via `lib/reference-catalog.ts`) and supports uploading an actual package photo (`sharp` WebP resize/encode ≤32 KiB stored in `package_photos` table via `lib/package-photos.ts`).
   - Includes live localized patient card preview and supports one-click **Confirm reviewed** (`POST /api/drafts/[id]/confirm`) or separate `PATCH` + `/verify` + `/publish`.

3. **BHEJO (`/bhejo/[id]`, `app/bhejo/[id]/page.tsx`, `components/Handoff.tsx`, `components/MedicinePlanner.tsx`)**  
   - Pharmacist workspace step 3. Displays the immutable published snapshot, copyable card link, open-card link, and click-to-chat WhatsApp link (enabled only when `APP_ORIGIN` is a valid public HTTPS non-local origin).
   - Provides two print modes:
     - **Package labels**: numbered shape + name + verified strength.
     - **A4 Activity Tracker**: weekly grid tables for 3/5/7/14/30-day horizons from a confirmed course start date, plus separate unboxed sections for unspecified-duration and PRN medicines.

4. **DAWAI CARD (`/c/[token]`, `app/c/[token]/page.tsx`, `components/PatientCard.tsx`, `components/useDoseJournal.ts`, `components/ReminderPanel.tsx`, `components/Speech.tsx`)**  
   - Anonymous, server-rendered patient card accessible for 7 days from publication via a 256-bit base64url bearer token (`43` URL-safe chars). Works without JavaScript for reading instructions.
   - Client-side enhancements:
     - Shared Web Speech narration (`lib/narration.ts`, `lib/voices.ts`) with pause/resume/stop and optional server-side Sarvam TTS fallback (`POST /api/card-audio`, `lib/sarvam.ts`).
     - Device-local dose journal (`lib/tracking.ts`, `PatientJournal`) storing self-reported taken timestamps and reminder preferences in `localStorage` under a pseudonymous key (`digest("journal:" + token)`).
     - Opt-in exact-clock reminders (in-app banner + optional browser `Notification` API) and an isolated accelerated 14:00 reminder demonstration.

### Backend & Data Layer

- **API Routes (`app/api/`)**:
  - `GET /api/health` — executes `SELECT id FROM drafts LIMIT 1` to initialize schema idempotently and verify DB connectivity.
  - `POST /api/drafts` — creates a draft, sets `httpOnly` `khurak_editor` owner cookie (`sameSite: "strict"`), enforces rate limits.
  - `GET /api/drafts/[id]` — fetches owner draft.
  - `PATCH /api/drafts/[id]` — updates transcript (resets extraction/review/verified to `DRAFT`) or saves review (`NEEDS_REVIEW`) with optimistic revision check.
  - `POST /api/drafts/[id]/extract` — runs `demo`, `local`, or `gemini` extraction on `DRAFT` revision.
  - `POST /api/drafts/[id]/verify` — validates rules and persists frozen `verified` card snapshot.
  - `POST /api/drafts/[id]/publish` — atomically writes immutable card snapshot + marks uploaded photos published (`published=1`, extends expiry to card expiry).
  - `POST /api/drafts/[id]/confirm` — single-request atomic save + validate + verify + publish (`NEEDS_REVIEW` or `VERIFIED`).
  - `POST /api/package-photos` — `lookup` (reference catalog) or `upload` (Sharp WebP ≤32 KiB into SQLite/libSQL up to 16 MiB total cap).
  - `GET /api/package-photos/[id]` — serves WebP bytes (owner-only until `published=1`, then bearer access until expiry).
  - `POST /api/card-audio` — optional Sarvam TTS proxy deriving utterance strictly from stored card snapshot.
- **Database (`lib/store.ts`)**:
  - `@libsql/client` supporting `STORAGE_MODE=local` (SQLite file `KHURAK_DATA_DIR/khurak.db` with WAL mode) or `STORAGE_MODE=turso` (remote Turso libSQL URL + auth token).
  - Four tables: `drafts`, `cards`, `buckets` (rate limiting), `package_photos`, all with indexed `expires` columns and periodic purge on access.

---

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js `^16.1.0` (App Router, `force-dynamic` routes, `--webpack` scripts) |
| UI Library | React `^19.2.0`, React DOM `^19.2.0`, Lucide Icons (`lucide-react ^0.562.0`) |
| Language | TypeScript `^5.9.0` (`strict: true`, target `ES2022`) |
| Styling | Tailwind CSS `^4.1.0` (`@tailwindcss/postcss`), CSS Modules, `app/globals.css` |
| Validation | Zod `^4.2.0` |
| Database / Storage | `@libsql/client ^0.17.0` (local SQLite or remote Turso libSQL) |
| Image Processing | `sharp 0.35.5` |
| Runtime | Node.js 24 (`v24.14.1` installed locally, `node:24-bookworm-slim` in Docker) |
| Testing & Linting | Node built-in test runner (`node --import tsx --test`), Playwright `^1.57.0`, Oxlint `1.29.0` |
| Containerization & CI | Docker (`Dockerfile`, `docker-compose.yml`), GitHub Actions (`.github/workflows/verify.yml`), Render config (`render.yaml`) |

---

## 3. Complete Feature Inventory

| ID | Feature | Location | Documented |
|---|---|---|---|
| F1 | Multilingual UI (`hi`, `en`, `hinglish`) & preference persistence | `components/Bolo.tsx`, `lib/ui-copy.ts`, `lib/messages.ts` | Yes |
| F2 | Independent Interface, Patient & Dictation language settings | `components/Bolo.tsx`, `app/api/drafts/[[...segments]]/route.ts` | Yes |
| F3 | Fictional sample fixture selector & Demo Mode extraction | `lib/samples.ts`, `lib/extraction.ts` | Yes |
| F4 | Local Rules deterministic multilingual parser (`en`, `hi`, `hinglish`) | `lib/local-extraction.ts` | Yes |
| F5 | Optional Live Gemini structured extraction with source grounding | `lib/extraction.ts` | Yes |
| F6 | Browser Web Speech API dictation (`DictateButton`) & Wispr Flow field support | `components/DictateButton.tsx`, `lib/dictation.ts` | Yes |
| F7 | Optional contact memory (patient WhatsApp & pharmacist phone) | `components/ContactContext.tsx` | Yes |
| F8 | Draft creation, owner cookie isolation, 7-day expiry, revision checks | `lib/store.ts`, `app/api/drafts/[[...segments]]/route.ts` | Yes |
| F9 | CHECK review UI: compact rows, auto-expand flagged row, chips, shortcuts | `components/ReviewEditor.tsx` | Yes |
| F10 | Clinical validation rules (`issuesFor`, identity conflicts, PRN, frequencies, reasons) | `lib/domain.ts` | Yes |
| F11 | Optional `reminderTime` input for named periods | `components/ReviewEditor.tsx`, `lib/domain.ts` | Partially (see Sec 4) |
| F12 | Confirmed course start date (`courseStart`) in CHECK & BHEJO | `components/ReviewEditor.tsx`, `components/Handoff.tsx`, `lib/course-calendar.ts` | Yes |
| F13 | Automatic licensed reference photo lookup (`Favipill 800 mg` via Wikimedia SHA-1 check) | `lib/reference-catalog.ts`, `components/ReviewPhoto.tsx` | Yes |
| F14 | Optional actual-package photo upload, preview, replace, remove, private-until-publish | `lib/package-photos.ts`, `app/api/package-photos/...` | Yes |
| F15 | One-click batch **Confirm reviewed** (`POST /confirm`) + legacy `verify`/`publish` | `lib/store.ts`, `components/ReviewEditor.tsx` | Yes |
| F16 | BHEJO card link copy (with fallback select) & open card | `components/Handoff.tsx` | Yes |
| F17 | BHEJO manual WhatsApp click-to-chat (gated to public HTTPS origin) | `lib/sharing.ts`, `components/Handoff.tsx` | Yes |
| F18 | Print mode 1: Matching numbered-shape medicine package labels | `components/Handoff.tsx`, `app/globals.css` | Yes |
| F19 | Print mode 2: A4 multi-week paper activity tracker (3/5/7/14/30 days) | `components/MedicinePlanner.tsx`, `lib/course-calendar.ts` | Yes |
| F20 | Anonymous patient wallet (`/c/[token]`), server-rendered no-JS readability | `app/c/[token]/page.tsx`, `components/PatientCard.tsx` | Yes |
| F21 | Web Speech narration (`Listen` controller: voice discovery, chunking, pause/resume/stop) | `lib/narration.ts`, `components/Speech.tsx`, `lib/voices.ts` | Yes |
| F22 | Optional Sarvam TTS cloud audio fallback (`POST /api/card-audio`) | `lib/sarvam.ts`, `app/api/card-audio/route.ts` | Yes |
| F23 | Device-local dose journal (check/undo, timestamp, one-time celebration, reduced motion) | `components/useDoseJournal.ts`, `lib/tracking.ts` | Yes |
| F24 | Opt-in exact-clock reminders (in-app alerts + Browser Notification + 14:00 demo) | `components/ReminderPanel.tsx`, `components/useDoseJournal.ts`, `lib/tracking.ts` | Yes |
| F25 | Rate limiting (fixed-window SQLite/libSQL `buckets` with `Retry-After`) | `lib/store.ts`, `lib/ui-copy.ts` | Yes |
| F26 | Health check endpoint (`GET /api/health`) & Error/NotFound pages (`Unavailable`) | `app/api/health/route.ts`, `components/Unavailable.tsx` | Yes |
| F27 | PWA Web App Manifest & static icons/SVG mark | `app/manifest.ts`, `public/` | Yes |
| F28 | Docker multi-stage build, Compose stack, and Render/Turso support | `Dockerfile`, `docker-compose.yml`, `render.yaml` | Yes |

---

## 4. Documentation-versus-Implementation Comparison

| Area | Documentation | Implementation Observation | Status |
|---|---|---|---|
| **Keyless startup & Local Rules** | `README.md`, `RELEASE_VERIFICATION.md`: Works without `.env` or API keys; parses English, Hindi, Hinglish incl. `"Dolo 650 in the morning and Pentos X 45 in the evening"`. | Implemented in `lib/local-extraction.ts`, `.env.example`, `docker-compose.yml`. | Implemented (needs execution test; see bug in Sec 5 regarding `"evening"` + clock time) |
| **`reminderTime` for named periods** | `DATA_AND_API_CONTRACTS.md`: "`reminderTime` is an independently reviewed local clock for a named period." | `ReviewEditor.tsx` renders `<input type="time">` for `reminderTime` on named-period doses, and `makeCard()` writes `reminderTime` onto `PatientItem`. **However**, `lib/tracking.ts` (`futureClocks`), `ReminderPanel.tsx`, and `PatientCard.tsx` only inspect `dose.section === "clock"` and `dose.time`, ignoring `dose.reminderTime` completely. | **Partially Implemented / Disconnected** |
| **`Cache-Control: no-store` on HTML** | `DOCKER_AND_DEPLOYMENT.md`: "Apply no-store to editor/card HTML, RSC payloads, API responses and audio." | API routes explicitly set `Cache-Control: private, no-store` (or `no-store` on `/api/health`). Page routes rely solely on Next.js `export const dynamic = "force-dynamic"`, which must be verified via actual HTTP header inspection. | Needs runtime verification |
| **Deployment state** | `README.md`, `RELEASE_VERIFICATION.md`: Notes current delivery is local Docker and GitHub; public URL & demo video are pending. | `render.yaml` exists for Render + Turso, and `.github/workflows/verify.yml` exists for CI, though the current workspace is a standalone extracted directory without `.git` or live deployment. | Pending deployment |
| **Optional `Gemini` & `Sarvam`** | `README.md`, `ADR-001-STACK.md`: Optional server-only integrations; missing key yields clear message instead of crashing. | `liveStatus()` returns `"Key not configured."` and `sarvamEnabled()` disables cloud button when unset. | Implemented (needs functional check) |

---

## 5. Existing Bugs and Technical Issues (Identified by Static Audit)

1. **`local-extraction.ts`: `"evening"` slot + clock time fails extraction (`LOCAL_CLARIFY` 422)**  
   - **Location:** `lib/local-extraction.ts` lines 391–430.  
   - **Details:** `slots` includes `"evening"`, added in the Nov 30 repair. However, the period+clock disambiguation block only checks `["morning", "afternoon", "night"].includes(preceding.when)`. Consequently, inputs such as `"Dolo one tablet in the evening at 7 pm"` or `"Zedara shaam 7 baje ek goli"` push **two** entries to `e.times` (`evening` and `clock`), triggering `if (e.doses.length > 1 || e.times.length > 1) fail()` and failing with `422 LOCAL_CLARIFY`. Similarly, contradictory qualifiers like `"evening at 8 am"` aren't caught by the period-contradiction logic.
2. **`reminderTime` for named periods is editable and persisted, but ignored in reminders & patient card UI**  
   - **Location:** `components/ReviewEditor.tsx` (L539), `lib/domain.ts` (L54, L106, L358), `lib/tracking.ts` (L63), `components/ReminderPanel.tsx` (L33), `components/PatientCard.tsx` (L171).  
   - **Details:** Pharmacists can set an `"Optional reminder time"` on a morning/afternoon/evening/night dose, and it is saved to the published card JSON (`dose.reminderTime`). However, `futureClocks()` in `lib/tracking.ts` skips every dose where `dose.section !== "clock"`, `ReminderPanel` returns `null` unless a `clock` section exists, and `PatientCard` alert display reads `m.instructions[r.index].time` (which is empty for named periods) instead of `reminderTime || time`. Either `reminderTime` should drive reminders & display on the patient card (with explicit label), or its contract needs alignment.
3. **Same-origin mutation check rejects `127.0.0.1` vs `localhost` mismatch with misleading UI error**  
   - **Location:** `lib/http.ts` (L6), `lib/config.ts` (L2–16), `lib/ui-copy.ts` (L202–297).  
   - **Details:** `readBody()` strictly compares `req.headers.get("origin") !== appOrigin()` (default `http://localhost:3000`). Accessing a local server at `http://127.0.0.1:3000` causes all mutations (`POST`/`PATCH`) to fail with HTTP `403 { error: { code: "ORIGIN" } }`. Because `apiErrors` in `lib/ui-copy.ts` has no `ORIGIN` key, the UI falls back to `UNEXPECTED` ("Something went wrong on the server") instead of explaining the origin mismatch.
4. **`Dockerfile` does not copy `next.config.ts` into the runtime stage**  
   - **Location:** `Dockerfile` lines 12–16.  
   - **Details:** Only `node_modules`, `.next`, `public`, and `package.json` are copied to the runtime stage. Need to verify during Phase 6 Docker execution whether Next.js 16 runtime preserves `headers()` (`X-Frame-Options`, `Referrer-Policy`, `X-Content-Type-Options`) and `poweredByHeader: false` from `.next` build manifests without `next.config.ts`.
5. **Client-side whitespace / date validation edge cases in `ReviewEditor.tsx`**  
   - **Location:** `components/ReviewEditor.tsx` lines 159, 227, 462.  
   - **Details:** `needsReason` checks `!!row.reason` without `.trim()`, whereas the server trims `reason` via Zod (`medicineSchema`), allowing whitespace-only reasons to pass client gating and fail on server `422`. Also, `<details open={blockers === 0 && !needsReason ? true : undefined}>` forces the details drawer open whenever there are 0 blockers and no reason needed, preventing users from keeping it collapsed across state updates.
6. **Orphaned temporary uploads in `package_photos` before publication**  
   - **Location:** `lib/package-photos.ts`, `components/ReviewPhoto.tsx`.  
   - **Details:** Replacing or removing an uploaded photo creates a new row in `package_photos` without deleting the discarded unpublished row for the same `(draft, medicine)`. Old unpublished rows remain counted against the 16 MiB global storage budget until the draft's 7-day expiry.
7. **Deployment configuration tied only to Render (`RENDER` / `RENDER_EXTERNAL_URL`)**  
   - **Location:** `lib/config.ts` (L5, L14), `lib/store.ts` (L70), `render.yaml`.  
   - **Details:** `appOrigin()` checks `APP_ORIGIN || RENDER_EXTERNAL_URL || "http://localhost:3000"`, and `store.ts` blocks local SQLite only when `process.env.RENDER` is set. For non-Render deployments (or Render deployments), `APP_ORIGIN` and `STORAGE_MODE` must be explicitly configured.

---

## 6. Missing Dependencies and Configuration

1. **Dependencies not yet installed:** `node_modules/` is absent. `npm ci` must be run to install dependencies and native bindings (`sharp`, `@libsql/client`).
2. **Playwright browsers:** Playwright Chromium / Chrome availability must be verified (`npx playwright install` if needed).
3. **No `.git` directory:** `khurak-main` is an extracted archive without Git history or remote origin configured. A public GitHub repository will need to be initialized/linked for CI and deployment in Phase 8.
4. **Environment files:** No `.env` file exists (intentional per keyless startup design; `.env.example` is present). Optional credentials (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `GEMINI_API_KEY`, `SARVAM_API_KEY`) are unconfigured.

---

## 7. Security and Reliability Concerns

- **Positive security controls already present:**
  - Owner capability cookie (`khurak_editor`) is 256-bit random (`secret()`), stored as SHA-256 hex digest in DB, `httpOnly`, `sameSite: "strict"`, and `secure` on HTTPS.
  - Card tokens are 256-bit random (`43`-char base64url), separate from draft IDs, and cards omit private transcripts, quotes, warnings, and change reasons.
  - Same-origin + `Content-Type: application/json` + 64 KiB body cap enforced in `readBody()`.
  - Parameterized SQL queries throughout `lib/store.ts` and `lib/package-photos.ts`; optimistic concurrency control via `revision` checks and atomic batch transaction in `writePublication()`.
  - Sharp image sanitization strips metadata, validates pixel limits (`4_000_000`) and formats (`jpeg`/`png`/`webp`, single frame), re-encodes to WebP ≤32 KiB, and enforces a 16 MiB total DB byte limit.
  - `Sarvam` audio endpoint constructs spoken lines strictly from the server-stored card snapshot (preventing arbitrary text-to-speech abuse) and validates RIFF/WAVE chunks.
  - `next.config.ts` configures `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Robots-Tag: noindex, nofollow`, `X-Frame-Options: DENY`, and `poweredByHeader: false`.
- **Reliability / security risks to watch:**
  - `buckets` fixed-window rate limits + `package_photos` 16 MiB global cap are shared across all anonymous users in SQLite/Turso; a public deployment without cleanup of superseded unpublished photos or IP-level throttling could hit the 16 MiB photo cap under heavy testing.
  - `lib/reference-catalog.ts` fetches Wikimedia Commons API on the server with a 1.8 s timeout and caches `sourceMatches` in module memory; in serverless/multi-worker hosting this cache is per-process.
  - Ephemeral container filesystems (e.g., Render Free, Fly without volumes, Railway without volumes) will lose local SQLite data across redeploys unless `STORAGE_MODE=turso` (or a persistent disk volume) is used.

---

## 8. Initial Execution Status

- **Dependencies installed:** No (`node_modules/` missing).
- **Build status:** Not yet built (`.next/` missing).
- **Database status:** Not yet initialized (`.data/` missing).
- **Tests run:** None yet (Phase 1 static analysis only).
- **Docker status:** Not yet built/started (Docker `29.9.3` and Compose `v5.7.1` are installed locally).
