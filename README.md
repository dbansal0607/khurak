# Khurak

**Har Dawai Ki Pehchaan, Har Khurak Ki Samajh.** Khurak pairs a printed number and shape on each fictional medicine package with the same identifier on a readable, spoken patient card. A pharmacist dictates or types instructions, checks the actual words and packages, and publishes an anonymous seven-day link so the patient can identify each packet even when packages look alike.

## Start with Docker

Install Docker Desktop with Linux containers, or Docker Engine with Compose. From the repository root run either command. The first build downloads the base image and npm dependencies.

```sh
docker compose up
```

```sh
docker compose up --build
```

Open [Khurak on localhost](http://localhost:3000). Both commands work without a `.env` file, account, or API key. The named volume `khurak_data` preserves published cards and uploaded package photos across container recreation. Use `docker compose down` to stop the stack and retain the volume.

## Try a handoff

1. **BOLO (`/`).** Select Hindi (default), English, or Hinglish, enter the required patient phone number, and dictate or type instructions (handles irregular voice punctuation, inline `Point N` / `(N)` / `First/Second` / bulleted lists, `1-0-1` regimens, `OD`/`BD`/`TDS`/`HS`/`SOS`, `Tab.`/`Cap.`/`Syp.`/`Drp.`, and `whenever there is fever`).
2. **CHECK (`/check/[id]`).** Each row displays its verified geometric SVG shape badge and an illustrative strip/bottle packaging guide (or uploaded/reference photo). Every flagged blocker provides one-click pre-options alongside custom inputs (package name confirmation, timing/clock/amount/unit presets, PRN condition & limit presets, food/duration chips, and confirmation reason presets). A single **Confirm reviewed** action affirms the batch and publishes the current revision.
3. **BHEJO (`/bhejo/[id]`).** Set the **Course start date** and **Days to print** (`3`, `5`, `7`, `14`, or `30` days), switch **Card & tracker language** (`hi`, `en`, `hinglish`), interact with the **Activity tracker** (clickable completion boxes, progress counter, today check-off, slot filter, week tabs, and printable legend/notes footer), configure the **Pharmacist callback number** (`Save course & contact` persists updates to the published card via `POST /api/drafts/[id]/handoff`), and share to the required **Patient phone number**.
4. **DAWAI CARD (`/c/[token]`).** Each medicine shows its crisp geometric shape badge, tablet/capsule strip or syrup/dropper bottle illustration (when no photo is attached), verified name, optional photo, and reviewed doses. Patients can switch the live card language between **English**, **हिन्दी**, and **Hinglish**, track today's progress bar, check off doses locally, listen offline or via browser Web Speech, and opt in to reminders and optional consented caregiver alerts while the page is open.

## Why voice-first?

Windows Wispr Flow inserts dictated text into the focused instructions field through its configured shortcut. The transcript stays visible and editable. The optional browser mic (`SpeechRecognition`) is separately feature-detected on secure origins (`localhost` or HTTPS) and appends finalized phrases without duplicating interim text.

| Extraction choice | Behavior |
|---|---|
| Sample demo | Matches whole supported fictional fixtures and documented variants (`Three medicines`, `Food correction`, `Package mismatch`, `Unclear medicine`, `Exact times & different doses`, `As-needed example`). |
| Local rules | Deterministic multilingual parser for English, Roman Hindi, and Devanagari with no API key. Keeps source spelling, handles `morning`/`afternoon`/`evening`/`night` (including clock qualifiers such as `shaam 7 baje` or `evening at 7 pm`), `1-0-1` regimens, irregular voice punctuation/points, distinguishes clocks from periods, and returns `422 LOCAL_CLARIFY` for unsupported wording. |
| Live Gemini | Optional server-only structured extraction with JSON schema and source quote grounding. Requires `ENABLE_LIVE=true`, `GEMINI_API_KEY`, and `GEMINI_MODEL`. |

## Languages, audio, reminders and caregiver alerts

BOLO persists interface, dictation, and patient language preferences separately (`hi`, `en`, `hinglish`). Medicine names, strengths, and quantities remain literal as reviewed. The shared Web Speech player (`Listen`) offers play, pause, resume, and stop, discovers matching `en-IN` or `hi-IN` voices, and degrades cleanly to readable instructions when voices are unavailable.

Patients can choose due-time reminders, 15 minutes ahead plus due time, or 45/30/15 minutes ahead plus due time, acknowledge or snooze upcoming reminders, mark doses taken directly, and opt in to a private consented caregiver alert inbox (`/caregiver`). Completion checkmarks and reminder settings stay in the browser's `localStorage` under a pseudonymous key. [Reminder behavior and delivery limits](docs/REMINDERS.md)

## Package photos

CHECK queries permitted reference photographs across bundled licensed images (`Dolo 650 mg`, `Ciplar 10 mg`, and Wikimedia Commons `Favipill 800 mg` tablet verified against `68b4d8a270ee65259e16fea7238c61681746df43`), with illustrative SVG strip/bottle packaging visuals whenever no photo is selected. An optional JPEG/PNG/WebP upload is re-encoded via `sharp` to WebP (≤32 KiB, 16 MiB total DB cap), kept private to the owner draft until publication, and served anonymously for the card's seven-day lifetime. [Photo catalog and licensing](docs/REFERENCE_IMAGES.md)

## Technology and architecture

- **Frontend / Server:** Next.js 16 App Router (`force-dynamic` routes), React 19, strict TypeScript 5.9, Tailwind CSS v4 + CSS Modules.
- **Validation & Media:** Zod v4, `sharp` 0.35.5, Lucide icons.
- **Storage & Runtime:** Node.js 24, `@libsql/client` (local SQLite in `local` mode or remote Turso libSQL in `turso` mode).
- **Security & Retention:** `httpOnly` `SameSite=Strict` owner capability cookie (`khurak_editor`), same-origin JSON mutation enforcement (`64 KiB` cap), fixed-window rate limits, optimistic revision checks, and independent 7-day expiry on drafts, published cards, and caregiver invitations.

[Architecture diagram](docs/ARCHITECTURE.md) · [API contracts](docs/DATA_AND_API_CONTRACTS.md) · [Verification rules](docs/SAFETY_AND_VERIFICATION.md)

## Installation and local execution

Prerequisites: Node.js 24+ and npm.

```sh
npm ci
npm run dev
```

For a local production build:

```sh
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000) (the default `APP_ORIGIN` is `http://localhost:3000`; use the same origin in the browser so same-origin mutation checks pass). The local SQLite database initializes automatically at `.data/khurak.db` on first request.

## Environment configuration

No `.env` file is required for local development or Docker Compose. See [.env.example](.env.example) for all variables and safe placeholders.

| Setting | Required | Purpose |
|---|---|---|
| `APP_ORIGIN` | Optional locally (`http://localhost:3000`); required in production if `RENDER_EXTERNAL_URL` is absent | Canonical origin used for share links and strict same-origin API checks. |
| `STORAGE_MODE`, `KHURAK_DATA_DIR` | Optional (`local`, `.data` locally / `/data` in Docker) | Selects SQLite (`local`) or remote Turso (`turso`). Render refuses `local` mode. |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Required only when `STORAGE_MODE=turso` | Remote libSQL database endpoint and scoped auth token. |
| `PORT`, `HOSTNAME` | Optional (`3000`, `0.0.0.0`) | Server listen port and host binding. |
| `ENABLE_LIVE`, `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional (`false` by default) | Enables server-side Gemini extraction; missing key shows `"Key not configured."` without breaking startup. |
| `ENABLE_SARVAM`, `SARVAM_API_KEY` | Optional (`false` by default) | Enables optional server-side Sarvam TTS (`POST /api/card-audio`); missing key disables cloud audio cleanly. |

## API overview

All editor mutations require JSON (`application/json`, `<= 64 KiB`), matching `Origin`, and the `khurak_editor` owner cookie.

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Initializes database tables idempotently and returns `200 { ready: true }` (or `503` if DB unreachable). |
| `POST /api/drafts` | Creates a 7-day draft (`201`) and sets the owner cookie. |
| `GET /api/drafts/[id]` | Fetches private draft for owning editor. |
| `PATCH /api/drafts/[id]` | Replaces transcript (resets to `DRAFT`) or saves edited review (`NEEDS_REVIEW`) at matching revision. |
| `POST /api/drafts/[id]/extract` | Extracts structured rows using `demo`, `local`, or `gemini` mode. |
| `POST /api/drafts/[id]/confirm` | Single-request atomic save, rule verification, photo check, and 7-day card publication (`201` / idempotent `200`). |
| `POST /api/drafts/[id]/handoff` | Persists course start date and pharmacist callback contact from BHEJO onto the published card and draft. |
| `POST /api/drafts/[id]/verify`, `.../publish` | Separate verification and atomic publication routes. |
| `POST /api/package-photos` | Licensed reference lookup (`lookup`) or bounded WebP upload (`upload`). |
| `GET /api/package-photos/[id]` | Serves uploaded WebP bytes (owner-only until publication, bearer thereafter). |
| `POST /api/card-audio` | Optional Sarvam TTS WAV synthesis from stored card snapshot (`503` when disabled). |
| `POST /api/caregiver`, `GET /api/caregiver` | Manages consented caregiver invitations and unacknowledged T-15 alert receipts. |

## Deployment

The repository includes a multi-stage `Dockerfile`, `docker-compose.yml`, and `render.yaml` configured for Docker web service hosting with `STORAGE_MODE=turso` and `/api/health` readiness checks. See [Docker and deployment runbook](docs/DOCKER_AND_DEPLOYMENT.md) for hosting steps.

## Testing

```sh
npm run lint
npm test
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

## Submission and scope

[Release verification](docs/RELEASE_VERIFICATION.md) · [Nine-page pitch deck](submission/Khurak-pitch.pdf) · [Recording and submission checklist](docs/SUBMISSION_CHECKLIST.md)

Use fictional instructions and dummy packages. The workflow records a simulated reviewer assertion and cannot establish professional qualifications, clinical accuracy, or ingestion. See the [official WhatsApp automation assessment](docs/PRODUCT_FLOW.md#whatsapp-integration-decision) for templates, consent, infrastructure, and costs.
