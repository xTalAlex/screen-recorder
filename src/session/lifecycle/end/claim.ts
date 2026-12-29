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
  state.endingPromise = null;
  if (getSessionStatus(state) === "ending") transitionSessionStatus(state, "idle");
}

/** Creates a settled-once promise gate used to publish a finalization early. */
function createGate(): {
  promise: Promise<void>;
  resolve(): void;
  reject(error: unknown): void;
} {
  let resolveGate: () => void = () => {};
  let rejectGate: (error: unknown) => void = () => {};
  const promise = new Promise<void>((resolve, reject) => {
    resolveGate = resolve;
    rejectGate = reject;
  });
  return { promise, resolve: () => resolveGate(), reject: (error) => rejectGate(error) };
}

/** Runs one ending finalization, sharing it with concurrent stop or failure calls. */
export async function runEndingClaim(
  state: SessionState,
  finalize: (recording: ActiveRecording) => Promise<void>,
): Promise<void> {
  if (state.endingPromise !== null) {
    await state.endingPromise;
  } else {
    const gate = createGate();
    state.endingPromise = gate.promise;
    const recording = claimRecording(state);
    if (recording !== null) {
      const ending = finalize(recording).finally(() => releaseClaim(state));
      ending.then(gate.resolve, gate.reject);
      await gate.promise;
    } else {
      state.endingPromise = null;
    }
  }
}
