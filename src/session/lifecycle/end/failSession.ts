import { toRecorderError } from "@src/errors";
import { getSessionStatus, transitionSessionStatus } from "@src/session/status";
import { releaseCapture, type SessionState } from "@src/session/lifecycle/state";
import { runEndingClaim } from "@src/session/lifecycle/end/claim";
import { invalidateStartAttempt } from "@src/session/lifecycle/begin/startAttempt";

/** Cancels a failed recording and reports the error to the session callbacks. */
export async function failSession(state: SessionState, error: unknown): Promise<void> {
  const recorderError = toRecorderError(error);
  if (state.status === "beginning") {
    invalidateStartAttempt(state);
    releaseCapture(state);
    transitionSessionStatus(state, "idle");
    state.onError(recorderError);
  } else {
    await runEndingClaim(state, async (recording) => {
      await recording.cancel().catch(() => {});
      releaseCapture(state);
      if (getSessionStatus(state) !== "disposed") state.onError(recorderError);
    });
  }
}
