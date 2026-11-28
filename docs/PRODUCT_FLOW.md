# Product flow

## BOLO · Speak

Choose Hindi (default), English or Hinglish. The same choice travels with the draft, preview, printable identifier, patient wording and audio. Selecting a listed fictional sample selects Demo. Editing a custom transcript selects Local rules unless the pharmacist chose Gemini. Wispr Flow inserts text into the focused field. Browser recognition, keyboard dictation and typing are available according to the device. Optional patient and pharmacy contacts stay in memory until the pharmacist explicitly approves a callback.

## CHECK · Review

Compare the transcript with the fictional prescription and dispensed packages. Each compact medicine row displays its fixed number and shape, name, timing and amount chips, stated food rule and duration. A numbered warning opens the relevant fields. Expand the row for original evidence, correction history, local times, units, editable text and voice correction. Read or listen to the patient preview before confirming. One checkbox affirms the package, prescription and preview for the batch. **Verify and publish** saves edits, verifies the resulting server revision and publishes its immutable snapshot. A failed publish after verification can be retried. Editing a clinical value clears the current confirmation and can require a reason.

## BHEJO · Label

Print one label per medicine, including medicine number, written shape, symbol, name and verified strength. A medicine keeps its number across every occurrence. Attach labels to dummy outer packages with the original name, strength, batch and expiry visible. The patient number selects the WhatsApp recipient. The callback is visible on the card only with consent.

## DAWAI CARD · Read, listen and record

Each package gets one wallet card. Exact times, named periods and as-needed directions retain their reviewed amounts. Each scheduled occurrence has its own local-date checkbox. Checking records a self-reported time, displays appreciation and suppresses its remaining reminders. Unchecking corrects an accidental entry. PRN stays outside tracking. The next clock appears only for an explicitly reviewed exact time.

Tracking begins with publication. The local calendar date of publication counts as the first tracking day for a stated duration. This limits which days the interface offers to record. A previous-format card with no publication timestamp remains readable. Instructions are visible in server-rendered HTML even with JavaScript off.

## Reminders

The patient can opt in for the exact time, five minutes ahead plus the exact time, or 15/10/5 minutes ahead plus the exact time. Upcoming events follow the browser’s local clock. Keep the page open. Mobile browser suspension may delay or skip an alert. Browser notifications require a separate patient gesture and device permission. The accelerated 14:00 example operates on separate display state.

The local journal stores a pseudonymous card identifier, expiry, occurrence/day keys, self-reported timestamps and preferences in this browser. The server receives no completion events. Other devices and the pharmacist have no access to those entries. With unavailable storage the session can still operate in memory. Expired entries are removed when a patient card is active or revisited.

## WhatsApp integration decision

A public deployment opens click-to-chat with the recipient number normalized to international digits and the actual card URL encoded into the message. An empty number opens the recipient chooser. Local URLs keep the copy and open actions available for same-device use. The user decides whether to send. [WhatsApp click-to-chat](https://faq.whatsapp.com/5913398998672934/)

Automatic reminders and appreciation messages are deferred to Round 3. An official integration would need a Meta business portfolio and WhatsApp Business Account, a registered business phone number, phone-number ID and server-held access token with appropriate messaging permissions. It also needs recipient consent and an opt-out process. Business-initiated messages outside the 24-hour customer-service window require approved templates. [Meta platform overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/) · [WhatsApp Business Messaging Policy](https://business.whatsapp.com/policy)

Our proposed implementation would need a durable scheduler, cancellation, retry deduplication and delivery-status webhooks. A queued or accepted request cannot establish delivery. Pricing depends on market, category and delivered messages. An always-free reminder service cannot be assumed. [Meta pricing](https://business.whatsapp.com/products/platform-pricing)
