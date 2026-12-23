import { releaseCapture, type SessionState } from "@src/session/lifecycle/state";

/** Permanently disposes the session, cancelling recording and capture. */
export function disposeSession(state: SessionState): void {
  if (state.status !== "disposed") {
    state.status = "disposed";
    state.clock.stop();
    state.unloadGuard.deactivate();
    void state.recording?.cancel().catch(() => {});
    state.recording = null;
    releaseCapture(state);
  }
}
