import type { CaptureOptions } from "@src/capture/screen/types";

/** Validates an optional numeric capture option against its supported range. */
function assertOptionalRange(
  name: string,
  value: number | undefined,
  min: number,
  max: number,
): void {
  if (value !== undefined && (!Number.isInteger(value) || value < min || value > max)) {
    throw new RangeError(`${name} must be an integer between ${min} and ${max}`);
  }
}

/** Validates optional boolean capture flags. */
function assertOptionalBoolean(name: string, value: unknown): void {
  if (value !== undefined && typeof value !== "boolean") {
    throw new TypeError(`${name} must be a boolean`);
  }
}

/** Validates optional callback capture options. */
function assertOptionalCallback(name: string, value: unknown): void {
  if (value !== undefined && typeof value !== "function") {
    throw new TypeError(`${name} must be a function`);
  }
}

/** Validates optional string capture options. */
function assertOptionalString(name: string, value: unknown): void {
  if (value !== undefined && typeof value !== "string") {
    throw new TypeError(`${name} must be a string`);
  }
}

/** Validates optional microphone constraint objects. */
function assertMicrophoneConstraints(value: unknown): void {
  if (
    value !== undefined &&
    (typeof value !== "object" || value === null || Array.isArray(value))
  ) {
    throw new TypeError("microphoneConstraints must be an object");
  }
}

/** Rejects contradictory microphone options before any capture prompt. */
export function assertMicrophoneOptions(
  options: Pick<CaptureOptions, "microphone" | "requireMicrophone">,
): void {
  assertOptionalBoolean("microphone", options.microphone);
  assertOptionalBoolean("requireMicrophone", options.requireMicrophone);
  if (options.microphone === false && options.requireMicrophone === true) {
    throw new RangeError("requireMicrophone cannot be true when microphone is false");
  }
}

/** Validates capture options before requesting browser media access. */
export function assertCaptureOptions(options: CaptureOptions): void {
  assertMicrophoneOptions(options);
  assertOptionalBoolean("systemAudio", options.systemAudio);
  assertOptionalString("microphoneDeviceId", options.microphoneDeviceId);
  assertMicrophoneConstraints(options.microphoneConstraints);
  assertOptionalCallback("onMicrophoneError", options.onMicrophoneError);
  assertOptionalCallback("onWarning", options.onWarning);
  assertOptionalRange("frameRateFps", options.frameRateFps, 1, 240);
  assertOptionalRange("maxVideoWidth", options.maxVideoWidth, 2, 7680);
  assertOptionalRange("maxVideoHeight", options.maxVideoHeight, 2, 7680);
}
