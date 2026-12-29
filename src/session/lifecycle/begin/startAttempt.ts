import type { ScreenCapture } from "@src/capture/screen";
import type { SessionState } from "@src/session/lifecycle/state";

/** Starts a new start attempt and returns its abort controller. */
export function beginStartAttempt(state: SessionState): AbortController {
  state.startController?.abort();
  const controller = new AbortController();
  state.startController = controller;
  return controller;
}

/** Aborts the current start attempt so stale continuations become no-ops. */
export function invalidateStartAttempt(state: SessionState): void {
  state.startController?.abort();
}

/** Checks whether a controller still owns the session's current start attempt. */
export function isCurrentStartAttempt(state: SessionState, controller: AbortController): boolean {
  return state.startController === controller && !controller.signal.aborted;
}

/** Releases a capture owned by one start attempt without touching a newer attempt. */
export function releaseAttemptCapture(
  state: SessionState,
  capture: ScreenCapture,
  onTrackEnded: () => void,
): void {
  capture.videoTrack.removeEventListener("ended", onTrackEnded);
  if (state.capture === capture) {
    state.capture = null;
    state.onTrackEnded = () => {};
    capture.release();
  }
}
