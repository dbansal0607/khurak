# Khurak release verification · 30 November 2026

## Release patch V2

| Gate | Result | Evidence |
|---|---|---|
| Exception-first CHECK | PASS | A clean three-medicine review still takes one deliberate click. Three client mutations became one revision-checked request. Chrome measured 146 ms in the first batch and 226 ms in the integrated run from enabled confirmation to BHEJO. Human reading time was outside the measurement. |
| Automatic photos | PASS | Four licensed photos cover Favipill 800 mg, Dolo 650 mg and Ciplar 10 mg tablets. The three Pharmassist source digests matched the live file index. Chrome changed, rejected and confirmed suggested Dolo images, recovered from a failed preview and rendered the selected image after refresh in an independent mobile-sized browser. |
| Multi-day paper tracker | PASS | Tests cover all five horizons, leap day, month changes, unknown duration, PRN and dose-specific amounts. The 30-day fixture produced five A4 pages with 63 active and 27 inactive cells. A separate seven-day example opened native Chrome print preview. |
| Patient journal | PASS | Due-only, T−15 and full T−45/T−30/T−15/T policies require explicit opt-in. The acknowledgement, snooze and completion states share a per-occurrence journal. Tests exercise advance and due stages, cancellation, reload, date boundaries and named slots. |
| Caregiver inbox | PASS | Two independent browser sessions accepted a one-use invitation and exercised the real same-origin request at T−15, visible inbox alert, display receipt and disconnect. No external messaging service was involved. |
| Keyless runtime | PASS | Production build, strict TypeScript, zero lint warnings, 41 unit/integration tests and 17 Chrome journeys, including denied device permission, snooze, acknowledgement and the due reminder. Docker rebuilt and started healthy. The published card and uploaded photo survived web container recreation. The ordinary Compose startup also returned healthy. |
| Submission deck | PASS | Eleven text-searchable 16:9 slides, 1,147,905 bytes. All pages rendered. The deck shows the weekly tracker, catalog coverage and tested delivery scope. |
| Physical demo and paid integrations | NOT RUN | Local Docker and GitHub are the approved targets. Physical handset audio, paper fit, a public phone-to-phone handoff, background push and automated WhatsApp delivery have no release verification. |

[Reminder contracts](REMINDERS.md) · [Source files and licensing](REFERENCE_IMAGES.md) · [GitHub Actions](https://github.com/dbansal0607/khurak/actions)

## Previous release, d96a8f2


The reported Local Rules sentence reached the server with an owner cookie and a valid draft. The old parser rejected “evening” and returned HTTP 422 with the word “separate” in its guidance. The browser matched the substring “rate” and displayed the quota message. The repaired parser keeps both literal package names, recognizes morning and evening, and leaves unstated fields empty. The client uses HTTP status, error code and Retry-After. A real local quota allows 60 attempts per owner per ten minutes. Gemini has separate limits.

CHECK now needs **one deliberate approval action** for an unflagged three-medicine case. Previously the reviewer ticked an affirmation and clicked the final button. Source comparison, required change reasons and critical warnings remain enforced on the server. Resolving flagged rows takes additional actions. Interface, dictation and patient languages can be selected independently. The patient language drives published labels, timetable and narration.

Each medicine wallet keeps its numbered shape, reviewed directions and optional confirmed photograph. Accessible completion records the first self-reported time for one scheduled occurrence on the device. Undo restores the unchecked state. A short celebration follows a new report, honors reduced motion and stays quiet on reload. Print modes provide matching package labels and a separate daily A4 timetable with pencil checkboxes and a distinct as-needed section.

The shared audio controller replaces competing control timers and idle cancellation. It owns a single playback session, waits for a matching voice, queues long wording, supports pause/resume/stop, and discards late callbacks. Missing voices and optional hosted-audio failures have visible states. Hardware audibility depends on the target device.

## Acceptance evidence

| Status | Acceptance test | Evidence |
|---|---|---|
| PASS | Keyless English, Hindi and Hinglish extraction | All five requested cases, a self-correction, separate quantity/strength, exact clocks, periods and an unsupported request. Dolo/Pentos reaches CHECK with both names, missing quantities and an identity flag. |
| PASS | Capture and session handling | Simulated mic interim/final events, duplicate finals, listening state and submitted transcript in Chrome. A team member separately confirmed the Windows Wispr Flow correction preserved both words. |
| PASS | Fast CHECK and publication | Three ordinary rows proceed with one approval click. Server tests cover unknown identities, changes requiring a reason, current revisions, replay, owner checks, legacy projections and separate seven-day lifetimes. |
| PASS | Language and persistence | Switch interface languages with the transcript intact. Separate dictation/patient settings survive refresh. CHECK and BHEJO stay in the reviewer language while patient content follows its reviewed language. |
| PASS | Automatic licensed package reference | Live Commons metadata and original file agreed on the pinned SHA-1. The Chrome workflow starts with a free-form Favipill prescription, resolves identity, confirms the suggested image and sees its credit on the public card. Coverage is one package. [Catalog, attribution and source](REFERENCE_IMAGES.md) |
| PASS | Optional actual-package uploads | File chooser, preview, replacement and removal, invalid input, access before publication, exact-identity checks and anonymous rendering after publication. Each normalized upload is at most 32 KiB, with a 16 MiB total photo-byte budget. |
| PASS | Narration control | Simulated voice readiness, English/Hindi/Hinglish selection, interruption, pause/resume/stop and invalid/empty WAV or provider errors. |
| PASS | Patient reading, completion and reminders | Mobile viewport, matching identifiers, no-script reading, timestamp, undo, refresh, reduced motion, opt-in exact-clock reminders and cancellation. |
| PASS | A4 planner and labels | Chrome generated a one-page A4 example with both reviewed clock times and different amounts. Rendered output was inspected. Buttons, navigation and the other print mode are hidden in print. |
| PASS | WhatsApp link construction | URL encoding, public HTTPS checks and local-only share behavior. The app opens a prepared message and the user sends it. |
| PASS | Release quality | 34 unit/integration tests and 12 production Chrome journeys passed locally. Lint, strict TypeScript and the production build passed. |
| PASS | Local Docker startup and persistence | Compose rebuilt and started healthy without a .env file. The smoke test published a fictional card, recreated the web container and read its original quantities, times and uploaded photo from the same URLs. |
| NOT RUN | Physical Android microphone, speaker, camera, installation and label fit | Chrome emulation and a generated PDF cover application behavior. These checks need the demonstration handset and printed packages. |
| BLOCKED | Actual WhatsApp delivery and receipt on a second phone | The agreed deployment is local Docker and GitHub. A persistent public HTTPS card origin is required for the off-network handoff. |
| NOT RUN | Live Gemini, live Sarvam and hosted Turso | Provider boundaries were tested with controlled responses. The keyless release uses local SQLite, Local Rules and browser speech. |

## Implementation map

| Area | Main files |
|---|---|
| Capture, interpretation and review | [BOLO](../components/Bolo.tsx), [dictation](../components/DictateButton.tsx), [local parser](../lib/local-extraction.ts), [CHECK](../components/ReviewEditor.tsx), [translations](../lib/messages.ts) |
| Storage and image APIs | [draft handler](../app/api/drafts/%5B%5B...segments%5D%5D/route.ts), [photo API](../app/api/package-photos/route.ts), [catalog](../lib/reference-catalog.ts), [media storage](../lib/package-photos.ts), [verification and transactions](../lib/store.ts) |
| Patient, audio and print | [wallet](../components/PatientCard.tsx), [journal](../components/useDoseJournal.ts), [narration](../lib/narration.ts), [handoff](../components/Handoff.tsx), [planner](../components/MedicinePlanner.tsx) |
| Release gates | [unit and integration tests](../tests), [Chrome journeys](../e2e), [Compose persistence check](../scripts/compose-smoke.mjs), [Actions workflow](../.github/workflows/verify.yml) |

The photo table is created idempotently in SQLite/libSQL. Drafts store the interface, dictation and patient languages. The owner-only photo API returns candidates or an upload ID. Verification resolves the selected ID and checks its package association. Publication grants access to an approved upload for the card lifetime in the same transaction. Prior cards remain readable. [API contracts](DATA_AND_API_CONTRACTS.md) · [Architecture](ARCHITECTURE.md) · [Docker runbook](DOCKER_AND_DEPLOYMENT.md)

The remaining submission work is the physical demonstration, the video and final team review before 23:59 IST on 30 November. [Submission checklist](SUBMISSION_CHECKLIST.md)
