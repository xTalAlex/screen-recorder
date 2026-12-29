import { transitionSessionStatus } from "@src/session/status";
import type { SessionState } from "@src/session/lifecycle/state";

/** Pauses an active recording and its elapsed clock. */
export function pauseSession(state: SessionState): void {
  if (state.status === "recording" && state.recording !== null) {
    state.recording.pause();
    if (state.status === "recording") {
      state.clock.pause();
      transitionSessionStatus(state, "paused");
    }
  }
}

/** Resumes a paused recording and its elapsed clock. */
export function resumeSession(state: SessionState): void {
  if (state.status === "paused" && state.recording !== null) {
    state.recording.resume();
    if (state.status === "paused") {
      state.clock.resume();
      transitionSessionStatus(state, "recording");
    }
  }
}
