# Product flow

## BOLO · Speak

Choose Hindi (default), English or Hinglish. Patient display and dictation can each follow the interface or use a separate saved language. The preview, printed instructions and patient speech follow the patient language. The original transcript keeps its spelling. Selecting a listed fictional sample selects Demo. Editing a custom transcript selects Local rules unless the pharmacist chose Gemini. Wispr Flow inserts text into the focused field. Browser recognition, keyboard dictation and typing are available according to the device. Optional patient and pharmacy contacts stay in memory until the pharmacist explicitly approves a callback.

## CHECK · Review

Compare the transcript with the fictional prescription and dispensed packages. Each compact medicine row displays its fixed number and shape, name, timing and amount chips, stated food rule and duration. The first flagged package opens automatically. Its missing quantity and timing have immediate shortcuts. A numbered warning opens another row. Expand the row for original evidence, correction history, local times, units, editable text and voice correction. Read or listen to the patient preview before confirming. One **Confirm reviewed** action affirms the package, prescription and preview for the batch. It saves edits, verifies the resulting server revision and publishes its immutable snapshot. A failed publish after verification can be retried. Editing a clinical value clears the current confirmation and can require a reason.

## BHEJO · Label

Exact licensed references appear in CHECK. Confirm a reference with a tap or optionally photograph the actual pack. Missing photos leave the printed identifier available. [Photo coverage](REFERENCE_IMAGES.md)

Print one label per medicine, including medicine number, written shape, symbol, name and verified strength. The separate A4 activity tracker takes an explicitly confirmed course start and a 3/5/7/14/30-day horizon. Weekly sections repeat the numbered identifiers. Short courses have inactive cells, and unspecified duration and as-needed instructions have separate unboxed sections. As-needed medicines have their own section. A medicine keeps its number across every occurrence. Attach labels to dummy outer packages with the original name, strength, batch and expiry visible. The patient number selects the WhatsApp recipient. The callback is visible on the card only with consent.

## DAWAI CARD · Read, listen and record

Each package gets one wallet card. Exact times, named periods and as-needed directions retain their reviewed amounts. Each scheduled occurrence has its own local-date checkbox. Checking records a self-reported time, displays a brief checkmark and appreciation with confetti when motion is enabled, and suppresses its remaining reminders. Unchecking corrects an accidental entry. PRN stays outside tracking. The next clock appears only for an explicitly reviewed exact time.

The confirmed course start governs a stated duration. The patient link expires seven days after publication. A previous-format card with no publication timestamp remains readable. Instructions are visible in server-rendered HTML even with JavaScript off.

## Reminders

The patient opts into due-time reminders or an advance cadence. For a 14:00 dose, the full sequence appears at 13:15, 13:30, 13:45 and 14:00. Acknowledgement suppresses advance stages, snooze defers a reminder and completion cancels the remaining stages. A separately consented caregiver can receive a private in-app alert at 13:45. [Reminder policy and channel limits](REMINDERS.md)

The local journal stores a pseudonymous card identifier, expiry, occurrence/day keys, self-reported timestamps and preferences in this browser. The server receives no completion events. Other devices and the pharmacist have no access to those entries. With unavailable storage the session can still operate in memory. Expired entries are removed when a patient card is active or revisited.

## WhatsApp integration decision

A public deployment opens click-to-chat with the recipient number normalized to international digits and the actual card URL encoded into the message. An empty number opens the recipient chooser. Local URLs keep the copy and open actions available for same-device use. The user decides whether to send. [WhatsApp click-to-chat](https://faq.whatsapp.com/5913398998672934/)

Automated WhatsApp reminders and appreciation messages are deferred to Round 3. An official integration would need a Meta business portfolio and WhatsApp Business Account, a registered business phone number, phone-number ID and server-held access token with appropriate messaging permissions. It also needs recipient consent and an opt-out process. Business-initiated messages outside the 24-hour customer-service window require approved templates. [Meta platform overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/) · [WhatsApp Business Messaging Policy](https://business.whatsapp.com/policy)

Our proposed implementation would need a durable scheduler, cancellation, retry deduplication and delivery-status webhooks. A queued or accepted request cannot establish delivery. Pricing depends on market, category and delivered messages. An always-free reminder service cannot be assumed. [Meta pricing](https://business.whatsapp.com/products/platform-pricing)
