import { toRecorderError } from "@src/errors";
import {
  getSessionStatus,
  releaseCapture,
  setSessionStatus,
  type SessionState,
} from "@src/session/lifecycle/state";
import { claimRecording, releaseClaim } from "@src/session/lifecycle/end/claim";

/** Ends the active recording, releasing capture and reporting the result. */
export async function endSession(state: SessionState): Promise<void> {
  if (state.status === "beginning") {
    setSessionStatus(state, "idle");
  } else {
    const recording = claimRecording(state);
    if (recording !== null) {
      try {
        const result = await recording.stop();
        releaseCapture(state);
        if (getSessionStatus(state) !== "disposed") state.onStopped(result);
      } catch (error) {
        releaseCapture(state);
        if (getSessionStatus(state) !== "disposed") state.onError(toRecorderError(error));
      } finally {
        releaseClaim(state);
      }
    }
  }
}
