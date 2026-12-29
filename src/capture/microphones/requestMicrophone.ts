import { createUnsupportedBrowserError, isDeviceSelectionError } from "@src/errors";
import { reportWarning } from "@src/support/report";
import type { WarningHandler } from "@src/support/types";
import { RECORDER_WARNING_FACTORIES } from "@src/support/warnings";

const DEFAULT_AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

/** Builds microphone constraints, merging optional consumer overrides. */
function buildMicrophoneConstraints(
  deviceId?: string,
  overrides?: MediaTrackConstraints,
  dropDeviceOverride = false,
): MediaTrackConstraints {
  const constraints: MediaTrackConstraints = { ...DEFAULT_AUDIO_CONSTRAINTS, ...overrides };
  if (dropDeviceOverride) delete constraints.deviceId;
  if (deviceId) constraints.deviceId = { exact: deviceId };
  return constraints;
}

/** Requests a microphone stream, falling back to the default device when stale. */
export async function requestMicrophone(
  deviceId?: string,
  overrides?: MediaTrackConstraints,
  onWarning?: WarningHandler,
): Promise<MediaStream> {
  const mediaDevices = typeof navigator === "undefined" ? undefined : navigator.mediaDevices;
  if (!mediaDevices || typeof mediaDevices.getUserMedia !== "function") {
    throw createUnsupportedBrowserError("Microphone capture is not supported by this browser");
  }
  let stream: MediaStream;
  try {
    stream = await mediaDevices.getUserMedia({
      audio: buildMicrophoneConstraints(deviceId, overrides),
    });
  } catch (error) {
    if (!deviceId || !isDeviceSelectionError(error)) throw error;
    stream = await mediaDevices.getUserMedia({
      audio: buildMicrophoneConstraints(undefined, overrides, true),
    });
    reportWarning(RECORDER_WARNING_FACTORIES["microphone-fallback"](error), onWarning);
  }
  return stream;
}
