import { toRecorderError } from "@src/errors";
import { getSessionStatus, transitionSessionStatus } from "@src/session/status";
import { releaseCapture, type SessionState } from "@src/session/lifecycle/state";
import { claimRecording, releaseClaim } from "@src/session/lifecycle/end/claim";

/** Cancels a failed recording and reports the error to the session callbacks. */
export async function failSession(state: SessionState, error: unknown): Promise<void> {
  const recorderError = toRecorderError(error);
  if (state.status === "beginning") {
    transitionSessionStatus(state, "idle");
    state.onError(recorderError);
  } else {
    const recording = claimRecording(state);
    if (recording !== null) {
      try {
        await recording.cancel().catch(() => {});
        releaseCapture(state);
        if (getSessionStatus(state) !== "disposed") state.onError(recorderError);
      } finally {
        releaseClaim(state);
      }
    }
  }
}
