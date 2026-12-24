import type { ListMicrophonesOptions, MicrophoneDevice } from "@src/capture/microphones/types";
import { toRecorderError } from "@src/errors";

/** Reads audio input devices from the browser, if enumeration is available. */
async function enumerateAudioInputs(): Promise<MediaDeviceInfo[]> {
  let devices: MediaDeviceInfo[] = [];
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.enumerateDevices === "function"
  ) {
    devices = await navigator.mediaDevices.enumerateDevices();
  }
  return devices.filter((device) => device.kind === "audioinput");
}

/** Lists available microphones, requesting permission when labels are hidden. */
export async function listMicrophones(
  options: ListMicrophonesOptions = {},
): Promise<MicrophoneDevice[]> {
  try {
    const labelPrefix = options.defaultLabelPrefix ?? "Microphone";
    let inputs = await enumerateAudioInputs();

    if (inputs.some((device) => !device.label)) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        inputs = await enumerateAudioInputs();
      } catch {
        inputs = inputs.filter((device) => device.deviceId !== "default");
      }
    }

    return inputs.map((device, index) => ({
      deviceId: device.deviceId,
      label: device.label || `${labelPrefix} ${index + 1}`,
    }));
  } catch (error) {
    throw toRecorderError(error);
  }
}
