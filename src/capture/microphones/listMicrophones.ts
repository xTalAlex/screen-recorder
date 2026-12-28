import type { ListMicrophonesOptions, MicrophoneDevice } from "@src/capture/microphones/types";
import { toRecorderError } from "@src/errors";
import { cleanupSafely } from "@src/support/safeRun";

/** Reads audio input devices from the browser, if enumeration is available. */
async function enumerateAudioInputs(): Promise<MediaDeviceInfo[]> {
  let devices: MediaDeviceInfo[] = [];
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.enumerateDevices === "function"
  ) {
    devices = await navigator.mediaDevices.enumerateDevices();
  }
  return devices.filter((device) => device.kind === "audioinput" && device.deviceId !== "");
}

/** Requests permission briefly so browsers reveal device labels. */
async function requestLabels(options: ListMicrophonesOptions): Promise<MediaDeviceInfo[]> {
  let inputs = await enumerateAudioInputs();
  const labelsHidden = inputs.some((device) => !device.label);
  const requestPermission = options.requestPermission ?? true;
  if (labelsHidden && requestPermission) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => cleanupSafely(() => track.stop()));
      inputs = await enumerateAudioInputs();
    } catch {
      inputs = inputs.filter((device) => device.deviceId !== "default");
    }
  }
  return inputs;
}

/** Removes duplicate device identifiers while preserving enumeration order. */
function uniqueInputs(inputs: MediaDeviceInfo[]): MediaDeviceInfo[] {
  const seen = new Set<string>();
  return inputs.filter((device) => {
    const isNew = !seen.has(device.deviceId);
    seen.add(device.deviceId);
    return isNew;
  });
}

/** Lists available microphones, requesting permission when labels are hidden. */
export async function listMicrophones(
  options: ListMicrophonesOptions = {},
): Promise<MicrophoneDevice[]> {
  try {
    const labelPrefix = options.defaultLabelPrefix ?? "Microphone";
    const inputs = uniqueInputs(await requestLabels(options));
    return inputs.map((device, index) => ({
      deviceId: device.deviceId,
      label: device.label || `${labelPrefix} ${index + 1}`,
    }));
  } catch (error) {
    throw toRecorderError(error);
  }
}
