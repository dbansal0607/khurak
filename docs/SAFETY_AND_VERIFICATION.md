# Safety and verification

Local extraction tokenizes the complete transcript into named package clauses. Literal amounts, units, strength, food and duration remain separate. An explicit daily frequency creates that many occurrences. The server requires each occurrence to have a checked time and preserves the stated count. Unknown references produce no publishable row. Unrepresented instructions require transcript clarification. Identity conflicts require re-entering the checked package name, in every language.

**Publication means a user asserted a review of fictional materials.** It confers no pharmacist credential, clinical validation, identity authentication or permission for clinical use. Display this distinction on CHECK and use the same terminology in the recording and pitch.

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> EXTRACTED: accepted parser output
    EXTRACTED --> NEEDS_REVIEW: attach server issues and preview
    NEEDS_REVIEW --> NEEDS_REVIEW: save reviewed fields
    NEEDS_REVIEW --> VERIFIED: recheck and sign current revision
    VERIFIED --> NEEDS_REVIEW: edit and invalidate sign-off
    NEEDS_REVIEW --> DRAFT: replace transcript
    VERIFIED --> DRAFT: replace transcript
    VERIFIED --> PUBLISHED: atomically freeze and publish
    PUBLISHED --> [*]
```

Create starts at DRAFT. Updating a DRAFT transcript leaves it in DRAFT. EXTRACTED and NEEDS_REVIEW are consecutive steps of a single commit. Even a complete extraction enters review. An extraction error leaves the prior DRAFT recoverable. Unsupported demo text stays in DRAFT, while recognized fixture D reaches NEEDS_REVIEW with no rows and an unidentified issue. The only useful next step for D is a clarified transcript. No caller may choose a state, set issue severity, replace evidence, mint identifiers or supply the publication snapshot.

## Decision procedure

1. **Account for the source.** Pass the exact transcript to the chosen adapter. Live extraction asks for literal transcription facts and corrections only. Treat the text as quoted data, disable external tools, accept no inferred quantities, brand substitutions or diagnosis. Use one schema, actual field quotes, a bounded response and a 12-second overall deadline. Reject malformed, excessive, truncated or refused output. Do not accept the first six rows of an oversized result. A repeated request is an explicit user action.
2. **Find issues independently.** Check recognized markers of identity conflict, correction and incompatible alternatives in the original text, even if the provider left its concerns empty. For recognized units, numbers, slots and food phrases, compare the candidate to the value derived from the cited clause. A disagreement or unsupported mapping becomes a review issue. Mark uncovered medicine clauses or unclear attachments for reconciliation. CHECK presents the whole transcript beside all extracted rows, including wording the model omitted.
3. **Verify identity and identifiers.** Require 1–6 unique server IDs and slot numbers, unchanged from the accepted extraction. Missing/placeholder names, unmatched packages, silent substitutions, duplicate-looking names or suspected identity conflict require prescription-and-package comparison. An identity conflict needs an explicit choice and saved reason. Re-extract if row count or identities need restructuring. Confirm strength where needed to distinguish two packages. Otherwise an unstated strength stays absent.
4. **Verify directions.** For this prototype require a positive per-dose amount and supported unit from the fictional source or reviewer reconciliation, plus an explicit schedule per medicine. Validate positive decimal/fraction numerically, including nonzero denominator. For each scheduled occurrence require one timing choice (morning, afternoon, night or a local 24-hour `HH:mm`) and its own positive dose and unit. Confirm ambiguous source phrases such as “at eight” against the fictional prescription. Reject duplicate timings within one medicine and invalid values such as `24:00`. PRN rows require their own dose, an explicit condition and an explicit use limit or interval checked against the source. Missing PRN detail blocks publication. Show separate PRN instructions verbatim in the reviewed language.
5. **Preserve uncertainty.** Duration, food rule, strength and notes can remain absent when unstated and unnecessary for identification. An explicit but unclear qualifier cannot be dropped to make the row pass. A resolved self-correction still requires acknowledgment. Unsupported units, tapering, alternating days and mixed scheduled-plus-PRN rows are out of scope. Leave publication blocked if the source cannot be faithfully represented. Never simplify a real instruction to fit the schema.
6. **Resolve against the material.** Field changes preserve the underlying candidate. Reviewer confirms all packages and checks that every stated instruction survives in the localized preview. Corrections to candidates and conflict choices need a brief rationale referring to the fictional prescription/package. Acknowledging a flag cannot clear a still-failing structural rule. A decision is valid only for its issue and current field values. Invalidate affected decisions and package matches on later edits. Changing patient language regenerates the preview and requires review again.
7. **Sign and publish.** Show a specific assertion, e.g. “I checked each dummy package, the fictional prescription and the patient-language preview.” Verify the saved revision and persist the approved snapshot. Store the resulting VERIFIED revision as `reviewedRevision`. Publishing this revision reruns the rules and compares the saved snapshot with the preview approved at sign-off. If the renderer version changes, require a new review. Public cards are immutable in v1. An error discovered after sharing requires retiring the old link operationally before any replacement is distributed.

| Hard stop | What unlocks it |
|---|---|
| No identifiable medicine, unaccounted medicine, unsupported schedule, more than six rows | Clarify the fictional input or choose another representable demonstration. A checkbox cannot bypass this. |
| Missing amount, time, PRN qualifier or unresolved contradiction | Enter explicit source-backed values, preview, revalidate and sign. |
| Identity dispute, conflicting food instructions or self-correction | Compare the original, correction and actual package. Explain the choice, match the package and acknowledge the final value. |
| Incomplete translation, stale revision, modified identifier, unsigned review | Complete patient-language wording or reload the latest authorized draft and review it. Reject foreign identifiers outright. |

## Public prototype controls

- Issue a cryptorandom owner capability as an HttpOnly, SameSite=Strict, host-only cookie, with Secure on HTTPS and a localhost HTTP exception for the judge. Reuse it for that browser's drafts. Store only its digest. For every private read, edit, print and publish, require the digest to match. Check mutation Origin against configured origin, require JSON and reject cross-site calls. Never include the capability in patient links.
- The public token carries read access until expiration. Render a generic link preview, set `Cache-Control: private, no-store`, `Referrer-Policy: no-referrer` and `X-Robots-Tag: noindex, nofollow`. Avoid third-party assets, analytics and link prefetch on sensitive routes. Redact full paths with tokens, bodies, phones, cookies and provider errors from application logs. Inspect platform logging separately.
- The release uses persistent owner and global quotas. Each editor has 10 creations, 10 extractions per selected mode and six new publications per ten minutes. Across owners the creation ceiling is 100 per hour and Gemini is capped at 25 daily requests. Optional Sarvam is capped at 24 requests per card per minute and 20,000 characters per day across the service. Charges to these counters precede provider calls. The application does not retain IP addresses.
- Keep patient numbers client-side and the pharmacist number opt-in. Disable public live providers by default. A publicly editable fictional prototype can still be misused by a link holder or an unqualified creator. Monitor usage during evaluation and provide the team an operator procedure to expire a reported card in the DB by token. Deletion cannot retract printed paper or forwarded copies.

## Safety acceptance examples

Check both independent seven-day deadlines at the exact expiry boundary. For a medicine with a morning dose and a different dose at an exact clock time, verify the two rendered and spoken occurrences against the reviewed source. Try to publish an unsigned draft, an incorrect revision, another owner's draft, a row with no quantity, and a disputed brand after only ticking the sign-off box. None may create a card. Edit a VERIFIED field and verify that the previous sign-off is unusable. Submit two concurrent publish actions for the same verified review. Both authorized callers must recover one URL with the exact same package map and instructions. Assert that neither the private transcript nor the saved rationale appears in patient HTML or optional audio requests.
