# Voice and audio

English narration selects en-IN when available and falls back to another installed English voice. Hindi and Hinglish use Hindi voices. The card retains the reviewed text when a suitable voice is unavailable. Optional server audio selects en-IN or hi-IN from the published card.

## How words reach the reviewer

```mermaid
flowchart TD
  W["Focus textarea · speak Hinglish into Windows Flow"] --> T["Exact editable text visible to pharmacist"]
  M["Tap browser mic · permission + final results"] --> T
  K["Typing, keyboard dictation or explicit sample"] --> T
  T --> B["Banao · save transcript and selected mode"]
  B --> L["Local · parse literal package and dose clauses"]
  L -->|supported| V
  L -->|unrepresented clause| R
  B --> D["Demo · match whole supported example"]
  B --> G["Live · server-side Gemini schema extraction"]
  D -->|known example| V["Validate evidence, flag uncertainties"]
  D -->|unknown example| R["Keep transcript · explain and retry"]
  G -->|valid response| V
  G -->|timeout / key / limit / invalid| R
  V --> C["CHECK · reviewer edits and hears preview"]
  C --> P["Verified snapshot · same text on patient card and in speech"]
```

**Windows recording.** Finish Flow onboarding and sign-in. Select Hinglish explicitly in Flow. Focus a normal multiline textarea, hold the configured push-to-talk shortcut (Windows default Ctrl + Win), speak, release and wait for insertion. Keep field focus stable, support paste/selection/undo and allow editing with composition events. Khurak receives only the inserted text, has no Flow SDK and cannot attest which external tool produced a keystroke. The site's mic button controls browser recognition only. Film the speaker, focused field and visible insertion. [First dictation](https://docs.wisprflow.ai/articles/6409258247-starting-your-first-dictation) · [Hinglish selection](https://docs.wisprflow.ai/articles/3191899797-Use-Flow-with-multiple-languages)

**Self-correction rehearsal.** Speak fixture A with “teen din, nahi paanch din” and inspect both phrases. Flow's Smart Formatting/Backtrack can remove false starts. Test the available raw/no-cleanup setting. A second honest take is to dictate the first clause, allow insertion, then append the spoken correction in a separate dictation. If only the final value reaches Khurak, it can only display that evidence. Never manufacture the “3 → 5” history or splice in sample text as a live result. [Flow formatting and Backtrack](https://docs.wisprflow.ai/articles/5373093536-how-do-i-use-smart-formatting-and-backtrack)

**Browser fallback and Android.** On a secure context, feature-detect `SpeechRecognition` or `webkitSpeechRecognition`. Start from a labeled user gesture and explain that browser/OS speech services may process audio remotely. Do not request a separate recording stream. Set the intended dictation language (start with hi-IN for the rehearsed Hinglish input, test en-IN if needed). Keep this separate from the patient language. Show Listening, Stop and Cancel. Keep interim words separate. Append each final result once at the insertion point, preserving previous text. Stop when navigating, losing the component, cancelling or changing fields. CHECK uses the same text entry for literal corrections. Numeric/select edits remain explicit, with a readable confirmation.

On denied permission, missing microphone, silence, unsupported language, network loss or unavailable constructor, stop the listening state and keep the field contents. Offer retry, browser settings or device keyboard dictation/typing as appropriate. A present constructor cannot guarantee speech service availability. Test Chrome in its own tab, installed PWA mode and WhatsApp's in-app opening path. On a limited in-app browser, offer “Open in Chrome” instructions. No raw audio upload or recording retention in Khurak. [Web Speech specification](https://webaudio.github.io/web-speech-api/) · [Recognition support](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)

## Extraction behavior

| Mode | Input handling | Failure visible to user |
|---|---|---|
| Demo | Match the **entire** transcript to a small versioned list of fictional A–D examples. Normalize case, whitespace and sentence punctuation only. Preserve negation, decimal points, fractions, units and word order. Accept a spelling/number/script variant only after a reviewer adds it to the fixture. Preserve original evidence. D is a recognized failure example. | Unknown text, extra clinical words, another number, or ambiguous match → unsupported. Offer supported examples explicitly. No fuzzy brand matching, substring match or default fabricated card. |
| Live Gemini | Require both enabled configuration and a private key. Send only the fictional transcript, extraction schema and fixed instructions. Leave patient phone, callback number and audio out. Pin an eligible model after a real structured-output trial. Validate completion status, strict shape, row count, transcript quotes and actionable flags. | Distinguish missing key, invalid credential, provider refusal, malformed result, expired deadline and quota. Keep editable input and mode visible. An explicit switch to Demo Mode starts a separate request. |

## Patient speech and localization

1. Server renders the chosen language's reviewed patient text. CHECK and BHEJO preview the same instruction strings used by the patient page. Speak each occurrence's named slot or exact local clock time, number, shape, medicine name/strength and reviewed dose. Repeated uses of a package may have different doses. PRN has its own heading. Keep brand spelling visible. A fluent listener checks pronunciation on the target speaker.
2. Discover browser voices via `getVoices()` on load, subscribe to `voiceschanged`, refresh again on tap and remove listeners on unmount. Prefer an exact BCP 47 match, then another voice for the same base language. Set both voice and utterance language. Choose a local voice first if available. Show “Hindi voice unavailable on this device” when discovery settles empty and keep Retry available.
3. Begin after a user gesture. Queue one short occurrence at a time, cancel prior playback on a new tap, Stop or navigation, and guard against stale completion callbacks. Use events to distinguish Preparing, Speaking, Ended and Error. A bounded start watchdog (e.g. five seconds with no start) offers retry. A speak() call alone is no evidence of playback. Keep the text visible and offer per-medicine controls.
4. Optional Sarvam uses the same public snapshot and an explicit user action. The server selects the requested occurrence from the immutable card and sends its bounded utterance and locale. Request one allowed voice/model and codec, decode the provider response, return bounded audio with no-store and release object URLs when done. Audio starts on the client subject to media permissions. Missing key, unsupported locale, exhaustion, timeout or rejected play promise leaves browser speech/text available. No persistent audio files or open text-to-speech proxy. [Sarvam TTS](https://docs.sarvam.ai/api-reference/text-to-speech/convert)

**Release evidence.** Record device, OS, browser version, locale, voice name, whether network was needed, and the listener's confirmation for the number, shape, name, amount, time and food instruction. Also exercise an empty voice list, a blocked mic, an interrupted utterance and disconnected network. Hindi must have a real audible demonstration on the recording handset. If a voice pack or a second handset is needed, document which configuration worked. Repeat before enabling each additional language. [Speech synthesis specification](https://webaudio.github.io/web-speech-api/)
