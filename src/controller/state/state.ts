import type { RecorderError } from "@src/errors";
import type { RecordingResult } from "@src/recording/types";
import type { RecorderControllerStatus, RecorderSnapshot } from "@src/controller/types";

/** Mutable internal state owned by a recorder controller. */
export interface ControllerState {
  status: RecorderControllerStatus;
  elapsedMs: number;
  result: RecordingResult | null;
  error: RecorderError | null;
}

/** Creates the initial state of a recorder controller. */
export function createControllerState(): ControllerState {
  return {
    status: "idle",
    elapsedMs: 0,
    result: null,
    error: null,
  };
}

/** Checks whether the controller has been permanently disposed. */
export function isControllerDisposed(state: ControllerState): boolean {
  return state.status === "disposed";
}

/** Builds an immutable snapshot from mutable controller state. */
export function createControllerSnapshot(state: ControllerState): RecorderSnapshot {
  return {
    status: state.status,
    elapsedMs: state.elapsedMs,
    result: state.result,
    error: state.error,
  };
}
