import { transitionSessionStatus } from "@src/session/status";
import type { SessionState } from "@src/session/lifecycle/state";

/** Pauses an active recording and its elapsed clock. */
export function pauseSession(state: SessionState): void {
  if (state.status === "recording" && state.recording !== null) {
    state.recording.pause();
    state.clock.pause();
    transitionSessionStatus(state, "paused");
  }
}

/** Resumes a paused recording and its elapsed clock. */
export function resumeSession(state: SessionState): void {
  if (state.status === "paused" && state.recording !== null) {
    state.recording.resume();
    state.clock.resume();
    transitionSessionStatus(state, "recording");
  }
}
