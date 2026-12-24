import { getSessionStatus, transitionSessionStatus } from "@src/session/status";
import { releaseCapture, type SessionState } from "@src/session/lifecycle/state";

/** Permanently disposes the session, cancelling recording and capture. */
export function disposeSession(state: SessionState): void {
  if (getSessionStatus(state) !== "disposed") {
    state.clock.stop();
    state.unloadGuard.deactivate();
    void state.recording?.cancel().catch(() => {});
    state.recording = null;
    releaseCapture(state);
    transitionSessionStatus(state, "disposed");
  }
}
