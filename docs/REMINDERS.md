# Reminders and caregiver delivery

The patient enables reminders on a published Dawai Card and chooses the due time alone, 15 minutes before plus due time, or 45, 30 and 15 minutes before plus due time. System notifications require a second permission. The card shows the next reviewed time and remaining minutes. An exact reviewed reminder clock can accompany a named period. PRN and unconfigured periods have no timers.

## Schedule and patient actions

A dose occurrence uses the card-specific storage namespace plus local date, medicine number and occurrence index. Each publication has its own namespace and seven-day expiry. Dates follow the patient's device time zone. A confirmed course start and stated duration constrain the schedule. A known duration with no confirmed start stays unscheduled. Where duration is unspecified, the active link bounds the reminders. Spring-forward gaps are skipped and an overlapping clock time occurs once per local date. The open card recalculates on focus, storage changes and timer wakes.

| Patient action | Result |
|---|---|
| Acknowledge | Records awareness on this device. Later advance reminders stop. The due-time reminder remains. |
| Snooze | Defers reminders for 15 minutes, up to the reviewed due time. |
| Mark dose taken | Saves a self-reported timestamp in the same journal as the wallet checkbox and suppresses subsequent reminders. The wallet supports undo. |
| Open dose on card | Moves to the matching package and occurrence. |

Receipt keys suppress a repeat after a refresh. Browsers supporting Web Locks coordinate foreground tabs. Separate patient browsers keep independent journals. If persistent storage is unavailable the current page holds its entries. A sleeping, offline, suspended or closed device can miss a stage. The live timeline skips old reminders. Paper checkmarks stay on paper.

## Caregiver pairing and event status

The patient chooses the 45-minute sequence, consents to share the due time and unacknowledged status, and privately gives the invitation to a designated caregiver. The optional contact label stays on the patient device. Opening the link alone grants no inbox access. Explicit acceptance consumes the single-use invitation and creates a separate reader capability. Both parties can disconnect. Capabilities expire with the patient card. Caregiver events carry an occurrence key, due instant and state. The message contains the time and a request to check in.

At T−15 the active patient card checks opt-in, acknowledgement and self-reported completion. The server verifies caregiver acceptance, the immutable card, the submitted local date/time in the IANA zone, course eligibility and a 30-second trigger window. A database uniqueness constraint allows one event per pair and occurrence. Acknowledging or recording a dose cancels outstanding requests. A cancellation received before a delayed request also suppresses the request. Previously displayed receipts remain historical evidence. The visible caregiver inbox polls every five seconds. It posts a receipt only after the alert enters the visible viewport. A receipt means the browser displayed the alert. Human reading and subsequent action are unknown.

## Delivery options

| Channel | Release behavior and requirements |
|---|---|
| Foreground in-app | Implemented for patient and paired caregiver. Both need access to the same origin. The patient page must be running at the trigger. The caregiver can open the inbox before the due time. |
| Local system notification | Opt-in and permission-dependent, from the active patient page. The verified due time appears in the selected language. Denial leaves the in-app timeline available. |
| Background Web Push | Deferred. Reliable delivery requires HTTPS, a service worker, consent, valid subscriptions, a durable scheduler, retry policy and subscription cleanup. Render Free web services can sleep. Render cron jobs have a minimum monthly charge. [Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) · [Render Free](https://render.com/docs/free) · [Render cron](https://render.com/docs/cronjobs) |
| WhatsApp | Current public-HTTPS handoff prepares a message for a human sender. Business automation requires an official business account and number, permissions, recipient opt-in, applicable approved templates, scheduling and delivery-status handling. Costs depend on category and country. [Meta policy and platform assessment](PRODUCT_FLOW.md#whatsapp-integration-decision) |
| Accelerated demonstration | A separate fictional 14:00 timeline advances every three seconds. It models both consents, acknowledgement and cancellation. It never calls the caregiver API or generates a delivery receipt. |
