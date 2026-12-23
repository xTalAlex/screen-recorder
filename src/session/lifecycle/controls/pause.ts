import { setSessionStatus, type SessionState } from "@src/session/lifecycle/state";

/** Pauses an active recording and its elapsed clock. */
export function pauseSession(state: SessionState): void {
  if (state.status === "recording" && state.recording !== null) {
    state.clock.pause();
    state.recording.pause();
    setSessionStatus(state, "paused");
  }
}

/** Resumes a paused recording and its elapsed clock. */
export function resumeSession(state: SessionState): void {
  if (state.status === "paused" && state.recording !== null) {
    state.clock.resume();
    state.recording.resume();
    setSessionStatus(state, "recording");
  }
}
