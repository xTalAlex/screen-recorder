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

/** Lists available audio input devices. */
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
  const inputs = devices.filter((device) => device.kind === "audioinput");

  return inputs.map((device, index) => ({
    deviceId: device.deviceId,
    label: device.label || `${labelPrefix} ${index + 1}`,
  }));
}
