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
  microphoneMuted: boolean;
  selectedMicrophoneId: string;
  microphones: MicrophoneDevice[];
  microphonesLoading: boolean;
  microphonesError: RecorderError | null;
  result: RecordingResult | null;
  previewUrl: string | null;
  error: RecorderError | null;
}

/** Initial preferences accepted when creating controller state. */
export interface ControllerInitialState {
  selectedMicrophoneId?: string;
  microphoneMuted?: boolean;
}

/** Creates the initial state of a recorder controller. */
export function createControllerState(initial: ControllerInitialState = {}): ControllerState {
  return {
    status: "idle",
    recordingSupported: null,
    elapsedMs: 0,
    microphoneMuted: initial.microphoneMuted ?? false,
    selectedMicrophoneId: initial.selectedMicrophoneId ?? "",
    microphones: [],
    microphonesLoading: false,
    microphonesError: null,
    result: null,
    previewUrl: null,
    error: null,
  };
}

/** Builds an immutable snapshot from mutable controller state. */
export function createControllerSnapshot(state: ControllerState): RecorderSnapshot {
  return Object.freeze({
    status: state.status,
    recordingSupported: state.recordingSupported,
    elapsedMs: state.elapsedMs,
    microphoneMuted: state.microphoneMuted,
    selectedMicrophoneId: state.selectedMicrophoneId,
    microphones: Object.freeze(state.microphones.slice()) as MicrophoneDevice[],
    microphonesLoading: state.microphonesLoading,
    microphonesError: state.microphonesError,
    result: state.result,
    previewUrl: state.previewUrl,
    error: state.error,
  });
}
