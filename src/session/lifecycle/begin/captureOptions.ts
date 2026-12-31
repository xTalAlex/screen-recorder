import type { CaptureOptions } from "@src/capture/screen";
import { toRecorderError } from "@src/errors";
import type { RecorderSettings } from "@src/settings";
import type { RecorderStartOptions } from "@src/session/types";
import type { WarningHandler } from "@src/support/types";

/** Builds capture options from recorder settings and start options. */
export function buildCaptureOptions(
  settings: RecorderSettings,
  startOptions: RecorderStartOptions,
  onWarning?: WarningHandler,
): CaptureOptions {
  const options: CaptureOptions = {
    microphoneDeviceId: startOptions.microphoneDeviceId,
    audioGain: settings.audioGain,
    audioOutputStereo: settings.audioOutputStereo,
    frameRateFps: settings.frameRateFps,
    maxVideoWidth: settings.maxVideoWidth,
    maxVideoHeight: settings.maxVideoHeight,
  };
  if (startOptions.microphone !== undefined) {
    options.microphone = startOptions.microphone;
  }
  if (startOptions.systemAudio !== undefined) {
    options.systemAudio = startOptions.systemAudio;
  }
  if (startOptions.microphoneConstraints !== undefined) {
    options.microphoneConstraints = startOptions.microphoneConstraints;
  }
  if (onWarning !== undefined) {
    options.onWarning = onWarning;
  }
  if (startOptions.requireMicrophone !== undefined) {
    options.requireMicrophone = startOptions.requireMicrophone;
  }
  const onMicrophoneError = startOptions.onMicrophoneError;
  if (onMicrophoneError !== undefined) {
    options.onMicrophoneError = (error) => onMicrophoneError(toRecorderError(error));
  }
  return options;
}
