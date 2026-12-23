import { releaseCapture, type SessionState } from "@src/session/lifecycle/state";
import { claimRecording, releaseClaim } from "@src/session/lifecycle/end/claim";

/** Ends the active recording, releasing capture and reporting the result. */
export async function endSession(state: SessionState): Promise<void> {
  if (state.status === "beginning") {
    state.status = "idle";
  } else {
    const recording = claimRecording(state);
    if (recording !== null) {
      try {
        const result = await recording.stop();
        releaseCapture(state);
        if (state.status !== "disposed") state.onStopped(result);
      } catch (error) {
        console.error("Recording stop failed", error);
        releaseCapture(state);
        if (state.status !== "disposed") state.onError(error);
      } finally {
        releaseClaim(state);
      }
    }
  }
}
