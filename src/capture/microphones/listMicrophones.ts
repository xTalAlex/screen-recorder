import type { ListMicrophonesOptions, MicrophoneDevice } from "@src/capture/microphones/types";
import { createUnsupportedBrowserError, isPermissionDenied, toRecorderError } from "@src/errors";
import { cleanupSafely } from "@src/support/safeRun";

/** Checks whether the environment exposes audio input enumeration. */
function hasDeviceEnumeration(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.enumerateDevices === "function"
  );
}

/** Reads label-capable audio input devices from the browser. */
async function enumerateAudioInputs(): Promise<MediaDeviceInfo[]> {
  if (!hasDeviceEnumeration()) {
    throw createUnsupportedBrowserError("Microphone listing is not supported by this browser");
  }
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((device) => device.kind === "audioinput" && device.deviceId !== "");
}

/** Checks whether permission should be requested to reveal labels or devices. */
function needsPermission(inputs: MediaDeviceInfo[], requestPermission: boolean): boolean {
  return requestPermission && (inputs.length === 0 || inputs.some((device) => !device.label));
}

/** Checks whether a permission failure should degrade to the current device list. */
function canContinueWithoutPermission(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return isPermissionDenied(error) || name === "NotFoundError";
}

/** Requests permission briefly so browsers reveal device labels and ids. */
async function requestLabels(options: ListMicrophonesOptions): Promise<MediaDeviceInfo[]> {
  let inputs = await enumerateAudioInputs();
  const requestPermission = options.requestPermission ?? true;
  if (needsPermission(inputs, requestPermission)) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => cleanupSafely(() => track.stop()));
      inputs = await enumerateAudioInputs();
    } catch (error) {
      if (!canContinueWithoutPermission(error)) throw error;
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

/** Drops the synthetic default alias when physical devices are also listed. */
function withoutDefaultAlias(inputs: MediaDeviceInfo[]): MediaDeviceInfo[] {
  const hasPhysicalDevice = inputs.some((device) => device.deviceId !== "default");
  return inputs.filter((device) => !hasPhysicalDevice || device.deviceId !== "default");
}

/** Lists available microphones, requesting permission when labels are hidden. */
export async function listMicrophones(
  options: ListMicrophonesOptions = {},
): Promise<MicrophoneDevice[]> {
  try {
    const labelPrefix = options.defaultLabelPrefix ?? "Microphone";
    const inputs = withoutDefaultAlias(uniqueInputs(await requestLabels(options)));
    return inputs.map((device, index) => ({
      deviceId: device.deviceId,
      label: device.label || `${labelPrefix} ${index + 1}`,
    }));
  } catch (error) {
    throw toRecorderError(error);
  }
}
