# Voice and audio

## Capture

On Windows, focus the BOLO medicine instructions field and dictate with the separately installed Wispr Flow shortcut. Review the actual inserted words. The team confirmed that “teen” and “paanch” both appeared during the fictional duration-correction test. If Flow cleanup removes an earlier word, the app can only review the text it received. [Wispr Flow first dictation](https://docs.wisprflow.ai/articles/6409258247-starting-your-first-dictation)

The separate browser mic uses an available Web Speech recognition constructor on a secure origin. Interim words appear beside the field while the microphone listens. Only final result indices enter the editable transcript, once per session. Stopping lets the recognizer deliver its last words before submission. BOLO can select a separate dictation language. Recognition requests en-IN for English and hi-IN for Hindi or Hinglish. A denied microphone or unavailable service leaves text in place. CHECK offers dictation into the selected text field. Amounts, units and timing remain explicit editor controls.

## Extraction

| Mode | Source and failure behavior |
|---|---|
| Demo | Whole supported fictional samples and variants. Unknown sample wording is rejected. |
| Local | Deterministic tokenization of English, Devanagari and Roman Hindi. Extracts literal package candidates, strength, individual quantities, periods, clocks, daily frequency, food and duration. Explicit corrections keep the preceding value as private evidence. Ambiguous clocks stay empty. Unsupported clauses require editing the retained transcript. |
| Gemini | A server-side request supplies schema, prompt and fictional transcript. A validated response needs grounded quotes. Provider timeouts, errors and unrepresentable instructions leave the transcript editable. |

## Narration

CHECK, BHEJO and the public page read the same projected patient wording. The printable label, wallet and utterance use the same localized shape name (for example, Gola in Hinglish). An utterance includes timing, package number and shape, literal medicine name, stated strength and occurrence-specific direction. A shared controller owns one playback session across all controls. It waits for a compatible voice, queues short chunks in order and exposes play, pause, resume and stop. Starting another control ends the previous session. A late browser callback cannot stop the new one. The old implementation called cancel even at idle and different controls owned independent timers and voice listeners. Browser synthesis selects a matching voice (en-IN preferred for English, Hindi for Hindi/Hinglish). If discovery or playback fails the UI shows the readable fallback. Browser-exposed voices can use the network.

Optional Sarvam accepts only a published token, medicine number and occurrence. The server builds the utterance from the snapshot, selects en-IN or hi-IN and checks quotas. Clients cannot submit arbitrary text to this endpoint. The server checks for audio samples in the WAV data before returning it. The browser distinguishes provider, delivery and playback failures and releases audio URLs when playback ends. Browser tests cover empty voice lists and unavailable recognition. Confirm pronunciation and actual audibility on the demonstration phone. [Speech synthesis specification](https://webaudio.github.io/web-speech-api/)

V2 uses the selected patient language for reminder text and system notifications. An independently configured reminder time never rewrites the clinically reviewed spoken directions. The wallet audio continues to read the frozen occurrence. Caregiver alerts carry only a due time and upcoming reminder status.
