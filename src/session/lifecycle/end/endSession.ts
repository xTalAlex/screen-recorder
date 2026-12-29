import { toRecorderError } from "@src/errors";
import { getSessionStatus, transitionSessionStatus } from "@src/session/status";
import { releaseCapture, type SessionState } from "@src/session/lifecycle/state";
import { runEndingClaim } from "@src/session/lifecycle/end/claim";
import { invalidateStartAttempt } from "@src/session/lifecycle/begin/startAttempt";

/** Ends the active recording, releasing capture and reporting the result. */
export async function endSession(state: SessionState): Promise<void> {
  if (state.status === "beginning") {
    invalidateStartAttempt(state);
    releaseCapture(state);
    transitionSessionStatus(state, "idle");
  } else {
    await runEndingClaim(state, async (recording) => {
      try {
        const result = await recording.stop();
        releaseCapture(state);
        if (getSessionStatus(state) !== "disposed") state.onStopped(result);
      } catch (error) {
        releaseCapture(state);
        if (getSessionStatus(state) !== "disposed") state.onError(toRecorderError(error));
      }
    });
  }
}
