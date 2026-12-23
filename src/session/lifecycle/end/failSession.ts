import {
  getSessionStatus,
  releaseCapture,
  setSessionStatus,
  type SessionState,
} from "@src/session/lifecycle/state";
import { claimRecording, releaseClaim } from "@src/session/lifecycle/end/claim";

/** Cancels a failed recording and reports the error to the session callbacks. */
export async function failSession(state: SessionState, error: unknown): Promise<void> {
  if (state.status === "beginning") {
    setSessionStatus(state, "idle");
    state.onError(error);
  } else {
    const recording = claimRecording(state);
    if (recording !== null) {
      try {
        await recording.cancel().catch(() => {});
        releaseCapture(state);
        if (getSessionStatus(state) !== "disposed") state.onError(error);
      } finally {
        releaseClaim(state);
      }
    }
  }
}
