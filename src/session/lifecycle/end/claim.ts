import type { ActiveRecording } from "@src/recording";
import { getSessionStatus, transitionSessionStatus } from "@src/session/status";
import type { SessionState } from "@src/session/lifecycle/state";

/** Claims the active recording so concurrent stops or failures cannot take it twice. */
export function claimRecording(state: SessionState): ActiveRecording | null {
  let recording: ActiveRecording | null = null;
  if (state.status === "recording" || state.status === "paused") {
    state.clock.stop();
    state.unloadGuard.deactivate();
    recording = state.recording;
    state.recording = null;
    transitionSessionStatus(state, "ending");
  }
  return recording;
}

/** Releases the ending claim, returning the session to the idle state. */
export function releaseClaim(state: SessionState): void {
  if (getSessionStatus(state) === "ending") transitionSessionStatus(state, "idle");
  state.endingPromise = null;
}

/** Runs one ending finalization, sharing it with concurrent stop or failure calls. */
export async function runEndingClaim(
  state: SessionState,
  finalize: (recording: ActiveRecording) => Promise<void>,
): Promise<void> {
  if (state.endingPromise !== null) {
    await state.endingPromise;
  } else {
    const recording = claimRecording(state);
    if (recording !== null) {
      const ending = finalize(recording).finally(() => releaseClaim(state));
      state.endingPromise = ending;
      await ending;
    }
  }
}
