import type { ListMicrophonesOptions, MicrophoneDevice } from "@src/capture/microphones/types";
import { assertListMicrophonesOptions } from "@src/capture/microphones/validateListMicrophonesOptions";
import { createUnsupportedBrowserError, toRecorderError } from "@src/errors";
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

/** Checks whether a missing device failure should degrade to the current list. */
function canContinueWithoutDevice(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === "NotFoundError";
}

/** Requests permission briefly so browsers reveal device labels and ids. */
async function requestLabels(options: ListMicrophonesOptions): Promise<MediaDeviceInfo[]> {
  let inputs = await enumerateAudioInputs();
  const requestPermission = options.requestPermission ?? false;
  if (needsPermission(inputs, requestPermission)) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => cleanupSafely(() => track.stop()));
      inputs = await enumerateAudioInputs();
    } catch (error) {
      if (!canContinueWithoutDevice(error)) throw error;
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

/** Drops synthetic aliases when physical devices are also listed. */
function withoutDefaultAlias(inputs: MediaDeviceInfo[]): MediaDeviceInfo[] {
  const aliases = new Set(["default", "communications"]);
  const hasPhysicalDevice = inputs.some((device) => !aliases.has(device.deviceId));
  return inputs.filter((device) => !hasPhysicalDevice || !aliases.has(device.deviceId));
}

/** Lists available microphones, optionally requesting permission for labels. */
export async function listMicrophones(
  options: ListMicrophonesOptions = {},
): Promise<MicrophoneDevice[]> {
  assertListMicrophonesOptions(options);
  try {
    const labelPrefix = options.defaultLabelPrefix ?? "Microphone";
    const inputs = withoutDefaultAlias(uniqueInputs(await requestLabels(options)));
    return inputs.map((device, index) => ({
      deviceId: device.deviceId,
      groupId: device.groupId ?? "",
      label: device.label || `${labelPrefix} ${index + 1}`,
    }));
  } catch (error) {
    throw toRecorderError(error);
  }
}
