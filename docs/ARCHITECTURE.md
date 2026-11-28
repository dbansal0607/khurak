# Khurak · Approved architecture

**Approved on 28 November 2026.** Khurak is a Hindi-first prototype that connects a physical package to a reviewed instruction. The test of success is whether someone opening a WhatsApp link on a second phone can pick the matching dummy package and hear the approved direction for that time. The deadline in the team brief is **30 November 2026 at 23:59 IST**.

## Repository audit

| Inspected before writing | Observation |
|---|---|
| Working folder | `C:\Users\Dhruv Bansal\Desktop\khurak`. A listing including hidden entries counted zero. A hidden-file search returned no files. Git status reported that this folder and its parents do not form a repository. |
| Host and tooling | Windows x64, OS build 10.0.26300, PowerShell 7.6.9. Version commands returned Node 24.11.1, npm 11.6.2, pnpm 11.25.0 (Codex-provided shim), Corepack 0.34.2 and Git 2.49.0.windows.1. Yarn, Bun and sqlite3 CLI were absent from the shell lookup. |
| Docker | CLI 28.5.1, Compose plugin and standalone binary v2.40.2-desktop.1. Docker Desktop executable present. Context `desktop-linux`. The engine query failed because its named pipe was absent. Confirm Linux containers are running before milestone 1. |
| Device and service evidence | Chrome executable present at the standard Windows path. Microphones, Flow sessions, printer, Android hardware, voices, signed-in vendor dashboards, balances and remote resources were outside the audit. |

This audit records the workspace before implementation. The team-supplied submission rules are the acceptance baseline. The tests described here are acceptance targets.

## From a spoken instruction to the right package

```mermaid
flowchart TD
  subgraph Editor["1 · Pharmacist browser"]
    Flow["Windows · Wispr Flow"] -->|inserts text| Bolo["BOLO · editable transcript"]
    Mic["Android or desktop · supported browser mic"] -->|final words| Bolo
    Keyboard["Keyboard or explicit sample"] --> Bolo
  end
  subgraph App["2 · Khurak server · Next.js / Node"]
    Draft["Save private draft · owner cookie + revision"]
    Mode{"Which extraction mode did the pharmacist select?"}
    Fixture["Demo · exact fictional fixture"]
    Ground["Validate schema and source quotes · assign number, shape and color"]
    Verify{"Current revision, matched packages and all blockers resolved?"}
    Publish["Publish verified revision in one database transaction"]
  end
  Gemini["External Gemini API · private key"]
  Check["CHECK · compare transcript, dummy prescription, packages and Hindi preview"]
  Private[("Private records · draft, evidence, edits and sign-off")]
  Card[("Published card · frozen identifiers and reviewed wording")]
  Bolo -->|Banao| Draft --> Mode
  Draft --> Private
  Mode -->|Demo| Fixture -->|supported input| Ground
  Mode -->|Live| Gemini -->|structured candidates| Ground
  Fixture -->|unsupported input| Retry["Explain failure · preserve transcript"]
  Gemini -->|unavailable or invalid response| Retry
  Retry --> Bolo
  Ground --> Check
  Check -->|save edits| Private
  Check -->|request verification| Verify
  Verify -->|needs correction| Check
  Verify -->|sign current revision| Signed["VERIFIED · immutable review snapshot"]
  Signed --> Private
  Signed -->|pharmacist selects Publish| Publish --> Card
  subgraph Handoff["3 · Printed package and patient phone"]
    Bhejo["BHEJO · labels and share link"]
    Label["Number + shape on dummy outer package"]
    WA["WhatsApp composer · pharmacist presses Send"]
    Patient["Android browser or PWA · /c/token"]
    Text["Time slots, exact local times and as-needed instructions"]
    Voice["Suniye · browser reads reviewed wording"]
    Bhejo -->|print| Label
    Bhejo -->|open with card URL| WA -->|recipient opens link| Patient
    Patient --> Text
    Patient -->|tap Listen| Voice
  end
  Card -->|owner reads snapshot| Bhejo
  Card -->|token lookup and expiry check| Patient
```

The two database symbols are logical records in **one database per deployment**. Docker uses a SQLite file on a named volume. Render connects to a persistent Turso libSQL database. Server Components render the published patient page. The browser handles microphone interaction, printing, WhatsApp composition and speech playback. If the selected voice is unavailable, the instructions remain readable. When enabled, the optional Sarvam route accepts a card token, medicine ID and direction index. The server reads that occurrence's approved wording for synthesis.

## What a publication commits

```mermaid
sequenceDiagram
  actor R as Demo reviewer
  participant C as CHECK in browser
  participant S as Khurak server
  participant D as SQLite or Turso
  actor P as Patient
  R->>C: Compare each dummy package and the fictional prescription
  C->>S: Save edits with owner cookie and expected revision
  S->>D: Save review and recompute issues for this version
  S-->>C: Return issues and exact localized preview
  R->>C: Confirm package matches and request sign-off
  C->>S: Verify the displayed revision
  alt Missing dose, conflicting name or stale revision
    S-->>C: Explain the block or ask to reload the current version
  else All checks pass
    S->>D: Persist VERIFIED review for this revision
    S-->>C: Return verified revision
    R->>C: Select Publish
    C->>S: Publish that verified revision
    S->>D: Recheck review and atomically store one immutable card
    S-->>C: Return the same card URL on an authorized retry
    R->>P: Print matching labels and send the card link via WhatsApp
    P->>S: Open public card token
    S->>D: Read unexpired public snapshot
    S-->>P: Render reviewed patient text and matching identifiers
  end
```

For example, if the reviewer changes Dolo's timing after sign-off, the server invalidates the earlier sign-off. Publication requires a fresh review of the changed preview. After publication, the print view and patient card read the frozen snapshot. Reordering medicines into morning or night sections cannot renumber a package.

## Approved decisions

| Decision | Release specification |
|---|---|
| Demo recording | Use real Windows Flow dictation in labeled Demo Mode. Exercise Gemini separately with fictional input. Judges can complete the default flow without a key. |
| Languages | Deliver Hindi text and test audible Hindi on the target handset. Enable Marathi, Tamil and Bengali individually after fluent review and a device listening test. |
| Scheduled doses | Give each occurrence its own dose and either a morning, afternoon or night slot or an exact local clock time in 24-hour `HH:mm`. A medicine may have several occurrences with different doses. All use the same package identifier. |
| As-needed doses | Review the dose, condition and use limit or interval, then display them in the separate as-needed section. |
| Retention | A private draft expires seven days after creation. Its published card expires seven days after publication. Editing, reading and retrying publication preserve those deadlines. |

| Read next | Decisions owned here |
|---|---|
| [Stack and external dependencies](ADR-001-STACK.md) | Technology choices, current provider evidence, cost controls |
| [Product flow](PRODUCT_FLOW.md) | Routes, matching system, typography, printing, sharing |
| [Voice and audio](VOICE_AND_AUDIO.md) | Actual dictation, correction fidelity, Hindi playback, optional TTS |
| [Data and API contracts](DATA_AND_API_CONTRACTS.md) | Schemas, storage, requests, responses and concurrency |
| [Safety and verification](SAFETY_AND_VERIFICATION.md) | State machine, blocking issues and abuse controls |
| [Docker and deployment](DOCKER_AND_DEPLOYMENT.md) | Fresh clone, persistent storage, HTTPS, Android install |
| [Implementation and testing](IMPLEMENTATION_PLAN.md) | Owners, dates, file expectations and acceptance gates |
| [Submission checklist](SUBMISSION_CHECKLIST.md) | Release evidence, demo storyboard, deck and final handoff |

## Critical review

| Question | Judgment and evidence needed |
|---|---|
| 1. Feasible by 30 November? | Conditional on two available builders, a running Docker engine and access to the recording devices. Reserve the final day for artifacts and independent judging rehearsal. |
| 2. Stack too large? | Feasible with one process and DB driver. Both parsers use one domain layer. Skip queues, ORM, accounts, streaming, push reminders and background audio jobs. |
| 3. Genuine spoken input? | Yes by design. Record a person speaking into Flow and the resulting editable text. A sample click or automated browser event cannot establish this. |
| 4. Voice without Flow? | On a tested browser with working recognition and permission. Keyboard dictation is another device-dependent option. The field always accepts typing. |
| 5. No-key Docker boot? | Local DB, built-in fixtures and bundled UI assets have no runtime cloud dependency. Test both Compose commands on a clean clone. |
| 6. Honest Demo Mode? | Select the mode before extraction, label its result and retain the source badge through review and on the card. A live failure requires an explicit new choice. |
| 7. Safe ambiguity handling? | Source evidence, coverage check, hard blockers and a simulated review bound to one revision reduce risk. Natural-language understanding and reviewer competence are unproven. |
| 8. Persistent cards? | A named volume or remote libSQL transaction must survive a container recreation or Render redeploy. Quota, DB deletion and intended expiration still affect access. |
| 9. Android without installation? | The HTTPS card is a server-rendered page, accessible by link with no account. Test Chrome and WhatsApp’s link-opening path. |
| 10. Installable PWA feasible? | Yes. Provide a manifest, icons and standalone start URL. Verify actual install and relaunch on Android. Online-only scope keeps storage simple. |
| 11. Hindi audible on target? | Unknown until someone hears the number, name, amount and timing on the actual handset. This is an early release gate. |
| 12. Sarvam optional? | Yes. Remove its key and run the entire baseline. Use optional synthesis only with eligible credits and checked terms. |
| 13. ₹0 hosting? | Plausible within confirmed account allowances. Anyone evaluating locally can use Demo Mode. Record the actual account limits before enabling public providers. |
| 14. Real shareable URL? | Hosted HTTPS origin + persisted published token, tested over mobile data. A localhost link works only on the computer running Docker. |
| 15. Gemini or Render unavailable? | A conscious switch to a supported demo transcript handles extraction outage. Existing hosted cards require both Render and Turso. A local clone can demonstrate its own cards. |
| 16. Under three minutes? | The storyboard runs 170 seconds. Rehearse a continuous dictation, a real blocked publication and a physical match. Time the final export. |
| 17. Round 3 scope? | Authenticated professional identities, real-patient governance and provider eligibility, formal clinical and language validation, revocation/reissue workflow, production monitoring, advanced schedules, offline patient data and broader field trials need separate design. |

## Ten risks, highest severity first

| Rank | Failure | Corrective action / release gate |
|---|---|---|
| 1 · Critical | A missing, substituted or model-invented instruction reaches the patient | Require source-linked candidates, reconciliation against every package, structured conflict resolution and server-side revalidation. Block unsupported schedules. Run A–D and stale/concurrent write tests. |
| 2 · Critical | A label identifies a different package from its card | Freeze the slot on the reviewed medicine. Print, speak and display from the same snapshot. Have the second teammate match shuffled packages in grayscale. |
| 3 · High | Review or public sharing exposes personal information | Fictional inputs, private owner capability, minimized immutable public fields, short expiration and no patient phone in storage. Inspect network traffic and logs. |
| 4 · High | Windows dictation cleans away the correction or alters a medicine name | Select Hinglish, rehearse the actual Flow formatting setting, compare inserted text. Dictate two segments if necessary. Reconcile any spelling change on CHECK. |
| 5 · High | Hindi voice missing or mispronouncing a critical term | Listen on the intended Android device on day one. Try an installed Hindi voice or another tested handset. Keep readable text and truthfully label any audio failure. |
| 6 · High | Public card is unreachable or lost on restart | Use a hosted libSQL DB, pin the HTTPS origin and test a full redeploy plus cellular-network open. Check Render idle wake time. |
| 7 · High | Fresh clone fails because Docker is stopped, assets fetch at build unpredictably, or native DB binding is missing | Start the Linux engine. Lock dependencies, use a matching Debian runtime and test a real local insert after building from scratch. |
| 8 · High | Credentials, public abuse or limits invalidate ₹0 | Default public judging to Demo Mode, bound inputs and persistent quotas. Use eligible free accounts with paid overages disabled. |
| 9 · Medium | Android mic or PWA behavior differs from desktop | Test normal Chrome, installed launch, denied permission and WhatsApp opening. Offer Chrome/keyboard/typing when unavailable. |
| 10 · Medium | Two builders lose the submission window to extra languages or video production | Freeze Hindi first, record the physical loop by 29 November and set a submission target of 20:00 IST on the 30th. |

**Architecture approved.** Hardware playback, live provider eligibility, persistent hosted links and fresh-clone operation each have a separate release test.
