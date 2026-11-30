"use client";

import { useEffect, useReducer, useState } from "react";
import { pick, type Language } from "@/lib/language";
import { demoTimes, idleDemo, playDemo } from "@/lib/reminder-demo";
import { ui } from "@/lib/ui-copy";

const copy = {
  intro: [
    "Practice with a fictional 14:00 dose. All actions stay inside this simulation.",
    "14:00 बजे की काल्पनिक खुराक के साथ अभ्यास करें। हर क्रिया इसी डेमो तक सीमित है।",
    "14:00 ki ek kalpanik dose ke saath abhyaas karein. Saari kriyaayein isi demo tak seemit hain.",
  ],
  patientConsent: [
    "Example patient agrees to a caregiver alert",
    "डेमो में मरीज़ देखभालकर्ता को सूचना देने के लिए सहमत है",
    "Demo mein mareez caregiver ko alert dene ke liye sehmat hai",
  ],
  caregiverConsent: [
    "Example caregiver agrees to receive it",
    "डेमो में देखभालकर्ता सूचना पाने के लिए सहमत है",
    "Demo mein caregiver alert paane ke liye sehmat hai",
  ],
  advance: [
    "Reminder shown for the 14:00 dose.",
    "14:00 बजे की खुराक का अनुस्मारक दिखाया गया।",
    "14:00 ki dose ka reminder dikhaya gaya.",
  ],
  acknowledged: [
    "Acknowledged in the demo. Only the 14:00 due reminder remains.",
    "डेमो में अनुस्मारक देख लिया है। अब केवल 14:00 बजे का अनुस्मारक बाकी है।",
    "Demo mein reminder dekh liya hai. Ab sirf 14:00 ka reminder baaki hai.",
  ],
  due: [
    "The example dose is due now.",
    "डेमो की खुराक का समय हो गया है।",
    "Demo ki dose ka samay ho gaya hai.",
  ],
  caregiverExample: [
    "13:45 · Simulated caregiver alert. The 14:00 reminder is unacknowledged. Please check in if appropriate.",
    "13:45 · देखभालकर्ता के लिए काल्पनिक सूचना। 14:00 बजे के अनुस्मारक की पुष्टि अभी बाकी है। ज़रूरत लगे तो हाल पूछें।",
    "13:45 · Caregiver ke liye kalpanik alert. 14:00 ke reminder ki pushti abhi baaki hai. Zaroorat lage toh haal poochhein.",
  ],
  acknowledge: [
    "Acknowledge demo reminder",
    "डेमो अनुस्मारक देखने की पुष्टि करें",
    "Demo reminder dekhne ki pushti karein",
  ],
  take: [
    "Mark example dose taken",
    "डेमो की खुराक ली हुई दर्ज करें",
    "Demo ki dose li hui darj karein",
  ],
  taken: [
    "Dose marked taken in the simulation. Remaining demo reminders are cancelled.",
    "डेमो में खुराक ली हुई दर्ज हुई। बाकी डेमो अनुस्मारक रद्द हो गए।",
    "Demo mein dose li hui darj hui. Baaki demo reminders radd ho gaye.",
  ],
} satisfies Record<string, [string, string, string]>;

export function ReminderDemo({ language }: { language: Language }) {
  const [state, dispatch] = useReducer(playDemo, idleDemo);
  const [patientConsent, setPatientConsent] = useState(false);
  const [caregiverConsent, setCaregiverConsent] = useState(false);
  const t = ui(language);
  const label = (key: keyof typeof copy) => pick(language, ...copy[key]);
  const active = state.stage >= 0;
  const due = state.stage === demoTimes.length - 1;
  const advancing = active && !due && !state.taken;

  useEffect(() => {
    if (!advancing) return;
    const timer = window.setTimeout(() => dispatch({ type: "advance" }), 3000);
    return () => window.clearTimeout(timer);
  }, [advancing, state.stage]);

  function reset() {
    dispatch({ type: "stop" });
    setPatientConsent(false);
    setCaregiverConsent(false);
  }

  const status = state.taken
    ? "taken"
    : due
      ? "due"
      : state.acknowledged
        ? "acknowledged"
        : "advance";
  return (
    <details
      onToggle={(event) => {
        if (!event.currentTarget.open) reset();
      }}
    >
      <summary>{t("Try a reminder demonstration")}</summary>
      <p>{label("intro")}</p>
      {(!active || !advancing) && (
        <>
          <label>
            <input
              type="checkbox"
              checked={patientConsent}
              onChange={(e) => setPatientConsent(e.target.checked)}
            />
            {label("patientConsent")}
          </label>
          <label>
            <input
              type="checkbox"
              checked={caregiverConsent}
              onChange={(e) => setCaregiverConsent(e.target.checked)}
            />
            {label("caregiverConsent")}
          </label>
        </>
      )}
      <button
        type="button"
        className="secondary"
        onClick={() =>
          advancing
            ? reset()
            : dispatch({ type: "start", patientConsent, caregiverConsent })
        }
      >
        {advancing ? t("Stop demo") : t("Play demo")}
      </button>
      {active && (
        <>
          <div role="status" aria-live="polite">
            <p>
              <strong>{demoTimes[state.stage]}</strong> · {label(status)}
            </p>
            {state.caregiverExampleShown && <p>{label("caregiverExample")}</p>}
          </div>
          {!state.taken && (
            <div className="share-actions">
              {!state.acknowledged && !due && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => dispatch({ type: "acknowledge" })}
                >
                  {label("acknowledge")}
                </button>
              )}
              <button
                type="button"
                className="secondary"
                onClick={() => dispatch({ type: "take" })}
              >
                {label("take")}
              </button>
            </div>
          )}
        </>
      )}
    </details>
  );
}
