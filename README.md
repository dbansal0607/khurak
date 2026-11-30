# Khurak

**Har Dawai Ki Pehchaan, Har Khurak Ki Samajh.** Khurak pairs a printed number and shape on each fictional medicine package with the same identifier on a readable, spoken patient card. A pharmacist dictates the instructions, checks the actual words and packages, and creates a seven-day link. The patient can identify a packet even when several packages look alike.

## Start with Docker

Install Docker Desktop with Linux containers, or Docker Engine with Compose. From the repository root run either command. The first build downloads the base image and npm dependencies.

```sh
docker compose up
```

```sh
docker compose up --build
```

Open [Khurak on localhost](http://localhost:3000). Both commands work without a .env file, account or API key. The named volume `khurak_data` preserves published cards across container recreation. Use `docker compose down` to stop the stack and retain the volume.

Local rules also accepts “Dolo 650 in the morning and Pentos X 45 in the evening”. CHECK retains both literal package names, flags the unfamiliar name and leaves dose quantities open. A clarification displays the returned validation error. A real quota response shows its retry window.

CHECK opens the first flagged package and offers direct timing and quantity corrections. For a clean batch, **Confirm reviewed** uses one server write request with a revision check. BHEJO can print dated activity trackers in weekly sections for 3, 5, 7, 14 or 30 days. Select a confirmed start date. Each reviewed dose gets its own row and only the applicable dates receive boxes.

## Try a handoff

1. **BOLO.** Select Hindi, English or Hinglish. For a repeatable example, choose **Use a sample → Exact times & different doses** in English. For a custom fictional example try `Zedara one tablet at 08:30 and half a tablet at 20:15 after food for five days`. Optional contacts identify the recipient and callback.
2. **CHECK.** Compare each numbered row with the fictional prescription and package. Expand a row to edit an occurrence, inspect the quoted source or record a correction reason. Open the patient preview to read or listen. Use the chips for routine edits. A single **Confirm reviewed** affirms the batch against the prescription and packages and publishes the current revision.
3. **BHEJO.** Print matching package labels or a weekly A4 activity tracker with dated paper boxes. Use **Open card** or **Copy link** locally. On a public HTTPS deployment, **Send on WhatsApp** opens a prepared message to the selected recipient. The signed-in WhatsApp user presses Send. Entering a callback number does not change the sender.
4. **DAWAI CARD.** Each medicine has one wallet card showing its number, shape, verified name and each reviewed dose. Tick a particular occurrence to record it for today. The card shows the self-reported time and appreciation. Untick it to correct the entry.

## Why voice-first?

Windows Wispr Flow inserts dictated text into the focused instructions field through its configured shortcut. The transcript stays visible and editable, including any correction Flow preserves. The optional browser mic is separately feature-detected on localhost or HTTPS. The project receives text and requires no private Flow API. The team confirmed that real dictation preserved both “teen” and “paanch” in the fictional duration correction.

| Extraction choice | Behavior |
|---|---|
| Sample demo | Matches whole supported fictional fixtures and their documented variants. Useful for demonstrating missing amounts, brand conflicts and corrections. |
| Local rules | Processes supported English, Roman Hindi and Devanagari clauses with no key. Keeps source spelling, distinguishes explicit clocks from periods, and requires clarification for unsupported wording. “Twice daily” supplies a count and leaves the clock open. |
| Live Gemini | Optional server-only structured extraction with schema and source checks. Requires a configured model and credentials. All three modes require the same current-revision review before publication. |

## Languages, audio and reminders

BOLO remembers the interface, dictation and patient language preferences separately. Hindi is the default. English and Roman-script Hinglish are available across the workflow. Medicine names, strengths and amounts stay as reviewed. Confirm free-text directions in the patient’s language during CHECK. The shared player offers pause, resume and stop and waits for matching voices to load. Narration selects an installed English voice for English and a Hindi voice for Hindi or Hinglish. Speech availability and pronunciation depend on the device. Instructions remain readable without audio or JavaScript.

Patients choose due-time reminders, 15 minutes ahead plus due time, or 45/30/15 minutes ahead plus due time. Acknowledge, snooze or mark each occurrence taken from the open card. A private caregiver inbox can display one unacknowledged T−15 alert after both people opt in. The caregiver sees the due time and reminder status. Mobile suspension can prevent an alert. [Reminder behavior and delivery limits](docs/REMINDERS.md)

## Package photos

CHECK looks for permitted reference photographs using the reviewed brand, explicit strength and formulation. Confirm the suggested photo only after comparing the actual package. The catalog has four photos across Dolo 650 mg, Ciplar 10 mg and Favipill 800 mg tablets. Telma 40 and Thyronorm show the optional fallback. An optional camera or file upload stores a small WebP with the reviewed package in the same persistent database. Patients see the origin and credit on their card. [Photo catalog and licensing](docs/REFERENCE_IMAGES.md)

## Technology and architecture

Next.js App Router, React, strict TypeScript, Tailwind/CSS Modules, Zod, Node 24 and libSQL. The local database is SQLite. Optional hosting uses the same Docker image and remote Turso storage. The server saves private evidence and checks revisions before publishing an immutable patient snapshot. A draft lasts seven days from creation. A card lasts seven days from publication. [Architecture diagram](docs/ARCHITECTURE.md) · [API contracts](docs/DATA_AND_API_CONTRACTS.md) · [Verification rules](docs/SAFETY_AND_VERIFICATION.md)

## Development and configuration

```sh
npm ci
npm run dev
```

Use [localhost:3000](http://localhost:3000) for development. The local database defaults to `.data`. Store optional provider credentials only in server configuration. [Example values](.env.example) · [Deployment runbook](docs/DOCKER_AND_DEPLOYMENT.md)

| Setting | Purpose |
|---|---|
| `APP_ORIGIN` | Canonical public HTTPS origin, or the local default. Used for links and same-origin mutation checks. Render can supply `RENDER_EXTERNAL_URL`. |
| `STORAGE_MODE`, `KHURAK_DATA_DIR` | Local SQLite by default. The Compose volume maps to /data. |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Required in hosted `turso` mode. |
| `ENABLE_LIVE`, `GEMINI_API_KEY`, `GEMINI_MODEL` | Enable and configure optional Gemini extraction. |
| `ENABLE_SARVAM`, `SARVAM_API_KEY` | Enable optional per-dose Sarvam speech when browser synthesis fails. |

## Web and Android

Use a normal browser or its install menu when available. Khurak supplies a standalone manifest and app icons. Patient instructions are online-only. Android installation and audible Hindi narration on the recording handset still require a physical-device rehearsal.

## Screenshots

Captured from the running application with fictional instructions. The phone view uses a 360px Chrome viewport.

![English pharmacist workspace with the fictional sample in the editable field](docs/assets/bolo-desktop.png)

[Compact CHECK with unresolved directions](docs/assets/check-desktop.png) · [Hindi patient wallet on a mobile viewport](docs/assets/wallet-mobile.png)

## Testing

```sh
npm run lint
npm test
npm run build
npm run typecheck
npx playwright install chromium
npm run test:e2e
```

See the [V2 acceptance record](docs/RELEASE_VERIFICATION.md) for test totals, print output and delivery evidence. The three-medicine test needs a single **Confirm reviewed** click from CHECK. The browser suite also covers actual-package file selection, replacement and removal, a licensed reference, language persistence, microphone events, a print PDF, reduced motion and a 360px patient wallet. CI exercises both keyless Compose startup forms and confirms the same card and uploaded image survive container recreation. [GitHub Actions](https://github.com/dbansal0607/khurak/actions)

## Submission and scope

[Release verification and remaining device checks](docs/RELEASE_VERIFICATION.md)

[Public source](https://github.com/dbansal0607/khurak) · [Pitch deck PDF](submission/Khurak-pitch.pdf) · [Recording and submission checklist](docs/SUBMISSION_CHECKLIST.md). The current delivery is local Docker and GitHub. The public app URL and three-minute video are pending.

Use fictional instructions and dummy packages. The workflow records a simulated reviewer assertion. It cannot establish professional qualifications, clinical accuracy or ingestion. See the [official WhatsApp automation assessment](docs/PRODUCT_FLOW.md#whatsapp-integration-decision) for templates, consent, infrastructure and costs. Round 3 candidates include independently approved WhatsApp Business integration, background delivery, further language packs and a native Android application.
