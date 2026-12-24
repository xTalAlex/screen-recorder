import type { MicrophoneDevice } from "@src/capture/microphones/types";
import type { RecorderControllerStatus } from "@src/controller/status";
import type { RecorderSnapshot } from "@src/controller/types";
import type { RecorderError } from "@src/errors";
import type { RecordingResult } from "@src/recording/types";

/** Mutable internal state owned by a recorder controller. */
export interface ControllerState {
  status: RecorderControllerStatus;
  recordingSupported: boolean | null;
  elapsedMs: number;
  microphones: MicrophoneDevice[];
  microphonesLoading: boolean;
  microphonesError: RecorderError | null;
  result: RecordingResult | null;
  error: RecorderError | null;
}

/** Creates the initial state of a recorder controller. */
export function createControllerState(): ControllerState {
  return {
    status: "idle",
    recordingSupported: null,
    elapsedMs: 0,
    microphones: [],
    microphonesLoading: false,
    microphonesError: null,
    result: null,
    error: null,
  };
}

/** Builds an immutable snapshot from mutable controller state. */
export function createControllerSnapshot(state: ControllerState): RecorderSnapshot {
  return {
    status: state.status,
    recordingSupported: state.recordingSupported,
    elapsedMs: state.elapsedMs,
    microphones: state.microphones.slice(),
    microphonesLoading: state.microphonesLoading,
    microphonesError: state.microphonesError,
    result: state.result,
    error: state.error,
  };
}
