# Product flow · From a spoken handoff to a physical package

Every screen carries the visible line “Fictional demonstration. Khurak does not provide medical advice.” Localize it on the patient card. The product title is **Khurak — Har Dawai Ki Pehchaan, Har Khurak Ki Samajh**.

| Page | Components and user actions | Behavior when something goes wrong |
|---|---|---|
| BOLO · `/` | `TranscriptField`, Flow instructions, independent browser mic, patient-language selector (Hindi default), optional WhatsApp and pharmacist phone fields, Demo/Live selector, explicit sample button and large **Banao** action. Give the speech input its own Hinglish guidance. | Preserve the field through permission denial, unsupported fixture and provider failure. Announce the reason beside the field and focus it for correction. Confirm replacement of existing text before loading a sample. Missing live key reads “Key not configured.” |
| CHECK · `/check/[id]` | Owner-only transcript with evidence highlights beside up to six medicine panels. Each shows its identifier, source and self-corrections. Let the reviewer add or edit individual occurrences, choosing a named slot or exact local time plus its own dose and unit. Show patient-language preview, read-back and a per-medicine package match action. Finish with explicit simulated sign-off, then Publish. | Lead with a focusable summary linking to individual fields. Show original and proposed values. Missing timing, missing amount and identity conflict need specific resolutions. An obsolete tab must reload the saved revision before modifying it. |
| BHEJO · `/bhejo/[id]` | Owner view of the published card, printable labels, copyable URL and WhatsApp composer. Explain that anyone with the link can read the card until expiry. Offer “Print labels” only once the snapshot exists. | Local links get an “On this computer” label. On a local-only origin, disable the external share action and explain how hosted judging works. If clipboard fails, show a selectable address. |
| Patient · `/c/[token]` | Server-rendered heading and language, prominent **सुनिए** / Stop, morning **सुबह**, afternoon **दोपहर**, night **रात**, exact clock times when supplied, plus **ज़रूरत पड़ने पर** for reviewed PRN. Show identifier, exact medicine name/strength as reviewed, dose and verified instructions. Individual Listen controls. Optional **फ़ार्मासिस्ट को फ़ोन करें** link. | With JavaScript or audio unavailable, all instructions still appear as text. Show a quiet empty-slot message for an unused daily section. Invalid/expired links show a generic unavailable page with instructions to request a fresh card. Distinguish temporary service failure. |

## Medicine-to-package identity

| Fixed slot | Shape | Accent |
|---|---|---|
| 1 | Circle | Deep teal `#00665E` |
| 2 | Triangle | Rust `#944323` |
| 3 | Square | Indigo `#464994` |
| 4 | Diamond | Plum `#773B72` |
| 5 | Star | Ochre `#765400` |
| 6 | Hexagon | Blue `#20588A` |

Assign slots once in transcript order for a given extraction. Each medicine has its own stable ID. Visiting the night section, changing text or printing cannot renumber it. A fresh extraction replaces the draft mapping, invalidates review and requires matching every package again. Render shape, numeral and localized shape name together. Keep the number in dark ink beside the shape so thin labels remain legible. A medicine appearing at several times keeps one label and one identifier. Display the dose attached to each occurrence. Preserve exact clock times as local wall-clock values even when the phone's time zone changes. When reading a daily section, speak the identifier, name and instructions for that occurrence. “Listen to all” walks the same sections in display order.

Use a single `MedicineIdentifier` and a single patient-card projection on CHECK, BHEJO, paper and patient pages. A4 print stylesheet, black outlines, white paper, legible medicine name and strength when stated, one cut-out label per medicine, safe margins and no split labels. Hide controls and telephone numbers from the label sheet. Keep labels with a single handoff. Apply them to suitable outer packaging, preserving the original name, strength, batch and expiry. Verify fit on actual dummy packages at 100% scale and check grayscale print preview.

## Language and accessible layout

- Warm cream `#FFF8EA` canvas, deep teal `#004E49` headings/actions, charcoal `#182D2B` text, dark red `#862F28` for errors with an icon and written reason. Use a visible two-tone focus outline on dark and light backgrounds. Check rendered contrast, including disabled and focus states. Target 4.5:1 for normal text and 3:1 for meaningful UI boundaries. [WCAG contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- Use system sans-serif with installed Indic-script fallbacks. Verify glyphs, vowel signs, line height and wrapping on each enabled locale. Essential patient text starts at 1.75rem (28px with default settings), with 1.5 line height, 48px touch targets and no fixed-height text containers. Allow zoom, 320px width, 200% text and 400% reflow.
- One column on mobile, summary and detail side by side on wide screens. Keep source before editable fields in DOM order. Native controls, fieldsets, persistent labels, logical headings, skip link, polite live status and focus transfer on transitions. Test TalkBack, keyboard-only and grayscale.
- A versioned local phrase catalog describes slots, identifiers, food rules, units when supported and warnings. Preserve package spelling and strength. Editable literal details require reviewer-supplied patient-language wording. Preview the exact localized strings and their clinical fields side by side before sign-off. Never add an inferred meal, frequency or duration during translation.
- The selector lists Hindi, Marathi, Tamil and Bengali by native name. Mark unfinished packs as pending and keep them unselectable. Enable a pack after its text, layout and supported-device listening checks pass. A missing voice on another device affects playback only.

## WhatsApp and contact handling

Keep the optional patient number in memory on the BOLO-to-BHEJO client journey. If lost on refresh, let the pharmacist enter it again or choose a recipient in WhatsApp. Collect international format with a visible country code. Normalize validated numbers to digits only for `https://wa.me/<digits>?text=<encoded message>`. When blank, use `https://wa.me/?text=<encoded message>`. Encode the complete short message once. Include the public HTTPS link and a neutral description. Only the user presses Send. Verify on two devices and with a copy/paste fallback. Keep the number out of requests to Khurak, URLs on Khurak, analytics, logs and persistent browser storage. The optional pharmacist number appears publicly only after explicit consent on CHECK. [WhatsApp click-to-chat](https://faq.whatsapp.com/5913398998672934/)
