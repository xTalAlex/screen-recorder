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

/** Rejects contradictory microphone options before any capture prompt. */
export function assertMicrophoneOptions(
  options: Pick<CaptureOptions, "microphone" | "requireMicrophone">,
): void {
  if (options.microphone === false && options.requireMicrophone === true) {
    throw new RangeError("requireMicrophone cannot be true when microphone is false");
  }
}

/** Validates capture options before requesting browser media access. */
export function assertCaptureOptions(options: CaptureOptions): void {
  assertMicrophoneOptions(options);
  assertOptionalRange("frameRateFps", options.frameRateFps, 1, 240);
  assertOptionalRange("maxVideoWidth", options.maxVideoWidth, 2, 7680);
  assertOptionalRange("maxVideoHeight", options.maxVideoHeight, 2, 7680);
}
