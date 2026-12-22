/** Microphone device option returned by enumerateDevices. */
export interface MicrophoneDevice {
  deviceId: string;
  label: string;
}

/** Options for listing available microphones. */
export interface ListMicrophonesOptions {
  /** Prefix used for unlabeled input devices (default: "Microphone"). */
  defaultLabelPrefix?: string;
}

/** Lists available microphones, requesting permission when labels are hidden. */
export async function listMicrophones(
  options: ListMicrophonesOptions = {},
): Promise<MicrophoneDevice[]> {
  const labelPrefix = options.defaultLabelPrefix ?? "Microphone";
  let devices: MediaDeviceInfo[] = [];
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.enumerateDevices === "function"
  ) {
    devices = await navigator.mediaDevices.enumerateDevices();
  }
  let inputs = devices.filter((device) => device.kind === "audioinput");

  if (inputs.some((device) => !device.label)) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      devices = await navigator.mediaDevices.enumerateDevices();
      inputs = devices.filter((device) => device.kind === "audioinput");
    } catch {
      inputs = inputs.filter((device) => device.deviceId !== "default");
    }
  }

  return inputs.map((device, index) => ({
    deviceId: device.deviceId,
    label: device.label || `${labelPrefix} ${index + 1}`,
  }));
}
