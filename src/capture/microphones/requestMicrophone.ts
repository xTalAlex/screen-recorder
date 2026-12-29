import { createUnsupportedBrowserError, isDeviceSelectionError } from "@src/errors";
import { reportWarning, type WarningHandler } from "@src/support/report";

const DEFAULT_AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

/** Builds microphone constraints, merging optional consumer overrides. */
function buildMicrophoneConstraints(
  deviceId?: string,
  overrides?: MediaTrackConstraints,
): MediaTrackConstraints {
  const constraints: MediaTrackConstraints = { ...DEFAULT_AUDIO_CONSTRAINTS, ...overrides };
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
      audio: buildMicrophoneConstraints(undefined, overrides),
    });
    const fallbackLabel = stream.getAudioTracks?.()[0]?.label || "default microphone";
    reportWarning(
      `Microphone "${deviceId}" is unavailable; using ${fallbackLabel}`,
      error,
      onWarning,
    );
  }
  return stream;
}
