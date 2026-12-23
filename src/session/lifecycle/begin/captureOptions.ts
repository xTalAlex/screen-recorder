import type { CaptureOptions } from "../../../capture/screen";
import type { RecorderSettings } from "../../../settings";
import type { RecorderStartOptions } from "../../types";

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
  if (startOptions.onMicrophoneError !== undefined) {
    options.onMicrophoneError = startOptions.onMicrophoneError;
  }
  return options;
}
