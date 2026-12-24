import type { CaptureOptions } from "@src/capture/screen";
import { toRecorderError } from "@src/errors";
import type { RecorderSettings } from "@src/settings";
import type { RecorderStartOptions } from "@src/session/types";

/** Builds capture options from recorder settings and start options. */
export function buildCaptureOptions(
  settings: RecorderSettings,
  startOptions: RecorderStartOptions,
): CaptureOptions {
  const options: CaptureOptions = {
    microphoneDeviceId: startOptions.microphoneDeviceId,
    frameRateFps: settings.frameRateFps,
  };
  if (startOptions.requireMicrophone !== undefined) {
    options.requireMicrophone = startOptions.requireMicrophone;
  }
  const onMicrophoneError = startOptions.onMicrophoneError;
  if (onMicrophoneError !== undefined) {
    options.onMicrophoneError = (error) => onMicrophoneError(toRecorderError(error));
  }
  return options;
}
