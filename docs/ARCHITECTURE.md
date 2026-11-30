# Khurak architecture

The same Next.js application serves the pharmacist workspace, anonymous patient HTML and same-origin JSON handlers. Hindi is the default. English and Hinglish use the same validated medicine and occurrence records.

```mermaid
flowchart TD
  Flow["Wispr Flow / browser mic / typing"] --> B["BOLO · editable transcript and language"]
  B --> API["Owner cookie + bounded JSON + current revision"]
  API --> D["Exact fictional fixtures"]
  API --> L["Local multilingual rules"]
  API --> G["Optional server-side Gemini"]
  D --> R["CHECK · evidence, package comparison and editable occurrences"]
  L --> R
  G --> R
  R --> F["Exact licensed package reference or optional actual photo"]
  F --> S["Commons or Pharmassist · pinned file revisions"]
  F --> V
  R --> V["Server verifies current review and freezes patient wording"]
  V --> DB[("SQLite volume or optional Turso")]
  DB --> P["Atomic publication · anonymous seven-day URL"]
  P --> H["BHEJO · labels or weekly A4 activity tracker"]
  H --> W["Manual WhatsApp handoff on public HTTPS"]
  P --> C["Patient wallet · one card per package"]
  C --> A["Installed voice / optional Sarvam"]
  C --> J["Device-local dose journal"]
  J --> T["Opt-in reminders for a verified exact time"]
  T --> K["T−15 · signed-in capability and two-party consent"]
  K --> E[("SQLite/libSQL · one alert per pair and occurrence")]
  E --> I["Visible caregiver inbox"]
  I --> E
```

| Boundary | Implementation |
|---|---|
| Capture and extraction | The server keeps the original text. All three extraction modes return stable medicine IDs, explicit occurrence fields and private supporting evidence. |
| Verification | Zod validates submitted fields. Server-side checks cover missing and duplicate times, invalid quantities, identity conflicts, PRN requirements, explicit frequency, correction reasons and package matches. |
| Storage | The Node libSQL client uses a local file under Docker or a configured remote database. Drafts use hashed editor capabilities. Card lookup uses a 256-bit random token stored with the published record. Every read enforces expiry. |
| Photos | CHECK searches a permitted catalog for the reviewed identity. A reference ID is resolved again by the server. Uploaded WebP bytes are bound to draft, row and package identity. Publication grants access through the photo URL for the card lifetime. [Catalog and attribution](REFERENCE_IMAGES.md) |
| Publication | A transaction compares the live revision, inserts the approved public projection once and records its token on the private draft. Draft lifetime begins at creation. The card’s separate seven days begin at publication. |
| Patient client | Server-rendered instructions survive missing speech APIs and disabled scripts. The optional journal and reminders run only on the patient route. The browser stores pseudonymous dates and settings. |
| External providers | Flow or browser recognition delivers text. Optional Gemini receives fictional transcripts. Optional Sarvam receives one server-derived instruction. Provider credentials stay server-side. |

[API and storage contracts](DATA_AND_API_CONTRACTS.md) · [User flow](PRODUCT_FLOW.md) · [Verification](SAFETY_AND_VERIFICATION.md) · [Deployment](DOCKER_AND_DEPLOYMENT.md)
