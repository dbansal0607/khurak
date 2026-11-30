# Implementation and test plan

## Product revision

The initial app release, `fefb55b`, had real voice-text insertion, exact fixtures, a Hindi patient projection, revision-based review, per-occurrence timing and quantity, independent seven-day expiry and keyless Docker. The November 28 revision uses that working application and storage schema.

| Dependency order | Delivered behavior | Acceptance evidence |
|---|---|---|
| 1. Language contracts | Hindi, English and Hinglish travel with the draft, snapshot and speech request. Legacy verified Hindi drafts can still publish. | Projection and speech selection tests, persistence regression. |
| 2. Keyless extraction | English, Devanagari and Roman Hindi dictionaries and phrase rules. Distinct mode for custom wording. | Literal identifiers, varying amounts, corrections, daily-count blockers, unknown references, unsupported instructions. |
| 3. Pharmacist and patient workflows | Compact CHECK, batch review and publication, one wallet per package, matching print labels, device-local journal, opt-in exact-clock reminders, manual WhatsApp and copy fallback. | Production browser suite at desktop and 360px widths, no-script reading, unsupported voice, opt-in/cancel timeline and reload. |
| 4. Release verification | Consistent spoken/printed shape names, stricter contradiction and callback checks, real screenshots, release documentation, fresh-clone Docker verification. | Unit and browser suites, TypeScript, production build, two CI Compose starts and card persistence after recreation. |

## November 30 critical repair

The keyless failure was reproduced over HTTP. A local clarification containing “separate” matched the old “rate” error heuristic. The parser also lacked an evening slot. Commit `9538db9` preserves both package candidates, differentiates HTTP errors by status/code and displays real quota windows. Commit `994e815` centralizes narration and deduplicates final dictation.

The integrated repair measures one approval action on CHECK for three uncomplicated medicines. It covers exact reference confirmation, uploaded-photo privacy and removal, independent languages, per-dose reporting and the two print layouts. Physical hardware and cross-device checks are tracked in the [submission checklist](SUBMISSION_CHECKLIST.md).

## Running the checks

- `npm run lint` runs Oxlint against application code, scripts and tests with warnings treated as failures.
- `npm test` runs the Node test runner with tsx. It uses a temporary SQLite database and mocked provider boundaries.
- `npm run build` and `npm run typecheck` validate the production routes and strict TypeScript.
- `npm run test:e2e` starts the built app against an isolated local database. Browser tests use Chrome on Windows and Chromium in CI.
- GitHub Actions independently checks `docker compose up` and `docker compose up --build`. The smoke script publishes Demo A, recreates the container with its volume and reads both original times and quantities at the same URL.
- Approved human evidence includes Windows Flow inserting both duration phrases. A mobile viewport, a synthetic speech event and a notification stub each exercise application behavior. Physical Android playback, install, print fit and WhatsApp delivery are separate checks.

## Before November 30 at 23:59 IST

The team selected local Docker and GitHub. If a public handoff is later authorized, connect the hosted app to persistent storage and verify a seven-day link on the second device. Record an audible demonstration on the target phone, check the dummy package labels and finish the ≤3-minute video before submission. [Submission checklist](SUBMISSION_CHECKLIST.md)

## V2 delivery

The release adds a revision-checked confirmation request and weekly A4 paper trackers. The second batch expands exact photo coverage, adds patient awareness and snooze state, and connects consenting caregivers to a private foreground inbox. The demo remains independent of real events. [Acceptance record](RELEASE_VERIFICATION.md) · [Provider attribution](REFERENCE_IMAGES.md) · [Reminder contracts](REMINDERS.md)
