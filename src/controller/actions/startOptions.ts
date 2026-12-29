import type { ControllerState } from "@src/controller/state";
import type { RecorderError, RecorderErrorClassifier } from "@src/errors";
import type { RecorderStartOptions } from "@src/session/types";

/** Controller-level defaults merged into each session start call. */
export interface StartDefaults {
  microphone?: boolean;
  systemAudio?: boolean;
  requireMicrophone?: boolean;
  onMicrophoneError?: (error: RecorderError) => void;
  classifyError?: RecorderErrorClassifier;
  onError?: (error: RecorderError) => void;
}

/** Builds session start options from controller state, per-start options and defaults. */
export function buildStartOptions(
  state: ControllerState,
  startOptions: RecorderStartOptions,
  defaults: StartDefaults,
): RecorderStartOptions {
  const options: RecorderStartOptions = {
    microphoneDeviceId: state.selectedMicrophoneId === "" ? undefined : state.selectedMicrophoneId,
    microphoneMuted: state.microphoneMuted,
  };
  const microphone = startOptions.microphone ?? defaults.microphone;
  if (microphone !== undefined) {
    options.microphone = microphone;
  }
  const requireMicrophone = startOptions.requireMicrophone ?? defaults.requireMicrophone;
  if (requireMicrophone !== undefined) {
    options.requireMicrophone = requireMicrophone;
  }
  const systemAudio = startOptions.systemAudio ?? defaults.systemAudio;
  if (systemAudio !== undefined) {
    options.systemAudio = systemAudio;
  }
  if (startOptions.microphoneConstraints !== undefined) {
    options.microphoneConstraints = startOptions.microphoneConstraints;
  }
  const onMicrophoneError = startOptions.onMicrophoneError ?? defaults.onMicrophoneError;
  if (onMicrophoneError !== undefined) {
    options.onMicrophoneError = onMicrophoneError;
  }
  return options;
}
