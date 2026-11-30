# Khurak — 3-Minute Project Story & Product Demo Script

**Total Runtime:** ~2 minutes 50 seconds (under 3:00 limit)  
**Tagline:** *Har Dawai Ki Pehchaan, Har Khurak Ki Samajh.*  
**Recommended Setup:**  
- Desktop browser open on `/` (Khurak BOLO) with sample/voice transcript ready  
- Second browser window or mobile viewport (`360×800`) ready for DAWAI CARD (`/c/[token]`)  
- Optional caregiver inbox tab ready (`/caregiver`)  

---

## [0:00 – 0:35] The Story & Why This Matters *(~35s)*

> **Narration:**  
> *"Imagine Mrs. Sharma, 68 years old, walking out of a busy neighborhood pharmacy at 8 PM with a plastic bag full of medicine strips — a fever tablet, an acidity capsule before breakfast, a blood-pressure tablet at night, and a cough syrup. Most of those foil strips look identical, the pharmacist's handwriting says things like 'OD' or '1-0-1', and once she reaches home, Mrs. Sharma squints at the strips, guesses, or skips doses completely — or worse, takes the wrong pill at the wrong time.*  
> *Across India, millions of elderly patients and busy caregivers face this exact last-mile gap between a clinic prescription and a kitchen counter.*  
> *That's why we built **Khurak**: a voice-first, zero-login companion that pairs an unmistakable geometric shape on every medicine packet with an interactive, multilingual patient card and printable tracker."*

---

## [0:35 – 1:10] Act 1 — BOLO (`/`): Voice-First Capture *(~35s)*

- **Screen Action:** Show the Khurak BOLO workspace (`/`). Click **Local rules**, dictate or paste a natural irregular prescription into **Medicine instructions** (e.g., `First, Dolo 650: whenever there is fever, after food... Point 2) Pantoc 40 - 1 tablet before food in the morning; Point 3: Telma 40 — 1 tablet after food in the evening. (4) Syp. Relief: 5 ml at night`), enter the required **Patient phone number** (`9876543210`), and click **Build card**.

> **Narration:**  
> *"At the counter, a pharmacist doesn't have five minutes to fill complex forms. Using **BOLO**, they simply speak naturally — even with pauses, bullet points, '1-0-1' shorthand, or mixed punctuation — in Hindi, English, or Hinglish.*  
> *In Local Rules mode, Khurak parses everything deterministically with zero external API keys required, captures the patient's required WhatsApp mobile number right up front so the card reaches them directly, and prepares a structured verification screen."*

---

## [1:10 – 1:50] Act 2 — CHECK (`/check/[id]`): Clinical Safety & Visual Clarity *(~40s)*

- **Screen Action:** Show `/check/[id]`. Point out the **`✓ Shape verified`** geometric badges (`Circle`, `Triangle`, `Square`, `Diamond`), bundled reference photo / **Tablet blister strip** and **Syrup bottle** packaging visuals, and tap the one-click pre-options (`1 tablet`, `At most twice a day`, `5 days`, `✓ Pantoc 40`, `Confirmed dose and timing`). Click **Confirm reviewed**.

> **Narration:**  
> *"AI and rules must assist — never guess blindly on health. In **CHECK**, ambiguous or unrecognized items stay locked until reviewed.*  
> *Every medicine automatically gets a unique verified geometric shape — Circle, Triangle, Square, Diamond — paired with a real package reference photo or a crisp strip and syrup bottle illustration.*  
> *With one-click pre-options alongside custom fields, the pharmacist confirms missing limits, unknown package spellings, and durations in seconds — then clicks **Confirm reviewed** once."*

---

## [1:50 – 2:20] Act 3 — BHEJO (`/bhejo/[id]`): Interactive Tracker, Final Contact & Print *(~30s)*

- **Screen Action:** On `/bhejo/[id]`, switch **Card & tracker language** (`Hindi` / `English`), open **Activity tracker preview**, click **Today**, tick a day checkbox interactively showing **Tracker progress** (`1 / 5`), fill **Callback number**, check **Show this number on the patient card**, click **Save course & contact**, then show **Print activity tracker** / **Send on WhatsApp**.

> **Narration:**  
> *"At the final **BHEJO** step, the pharmacist sets today's course start date, adds their own callback number if they want the patient to reach back, and previews package labels or our interactive A4 Activity Tracker — complete with clickable daily boxes, time-of-day filters, and print-ready follow-up notes.*  
> *One tap sends the 7-day card link straight to Mrs. Sharma's WhatsApp."*

---

## [2:20 – 2:50] Act 4 — DAWAI CARD (`/c/[token]`): Patient Independence & Close *(~30s)*

- **Screen Action:** Open the patient URL in a `360px` mobile view. Switch the card live from **English → हिन्दी → Hinglish**, point out the Circle shape + **Tablet blister strip** / **Syrup bottle** guides, check off the morning dose updating **Today's progress**, click **Listen**, and briefly show **Enable in-app reminders** / **Caregiver alerts** (`Call the pharmacist`).

> **Narration:**  
> *"On Mrs. Sharma's phone, there's no app to install and no password to remember — it even works with JavaScript disabled.*  
> *She matches the green Circle sticker on her strip to the Circle and tablet-strip card on her screen, switches effortlessly between Hindi, Hinglish, and English, hears her instructions read aloud, checks off today's progress, and can even share consented overdue reminders with her daughter's caregiver inbox or tap to call her pharmacist.*  
> *Safe, offline-resilient, Docker-ready, and built for real patients.*  
> *Khurak — Har Dawai Ki Pehchaan, Har Khurak Ki Samajh. Thank you."*
