export const demoTimes = ["13:15", "13:30", "13:45", "14:00"] as const;

export type DemoState = {
  stage: number;
  acknowledged: boolean;
  taken: boolean;
  caregiverEnabled: boolean;
  caregiverExampleShown: boolean;
};

export const idleDemo: DemoState = {
  stage: -1,
  acknowledged: false,
  taken: false,
  caregiverEnabled: false,
  caregiverExampleShown: false,
};

type DemoAction =
  | { type: "start"; patientConsent: boolean; caregiverConsent: boolean }
  | { type: "advance" | "acknowledge" | "take" | "stop" };

// This reducer only models the fictional timeline. It has no journal or delivery adapter.
export function playDemo(state: DemoState, action: DemoAction): DemoState {
  if (action.type === "start") {
    return {
      ...idleDemo,
      stage: 0,
      caregiverEnabled: action.patientConsent && action.caregiverConsent,
    };
  }
  if (action.type === "stop") return idleDemo;
  if (state.stage < 0 || state.taken) return state;
  if (action.type === "acknowledge") return { ...state, acknowledged: true };
  if (action.type === "take") return { ...state, taken: true };
  if (state.stage >= demoTimes.length - 1) return state;

  const stage = state.stage + 1;
  return {
    ...state,
    stage,
    caregiverExampleShown:
      state.caregiverExampleShown ||
      (stage === 2 && state.caregiverEnabled && !state.acknowledged),
  };
}
