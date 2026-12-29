import type { ListMicrophonesOptions } from "@src/capture/microphones/types";

/** Validates runtime microphone listing options before touching browser APIs. */
export function assertListMicrophonesOptions(
  options: unknown,
): asserts options is ListMicrophonesOptions {
  const validObject = typeof options === "object" && options !== null && !Array.isArray(options);
  if (!validObject) throw new TypeError("listMicrophones options must be an object");
  const candidate = options as ListMicrophonesOptions;
  if (
    candidate.defaultLabelPrefix !== undefined &&
    typeof candidate.defaultLabelPrefix !== "string"
  ) {
    throw new TypeError("defaultLabelPrefix must be a string");
  }
  if (
    candidate.requestPermission !== undefined &&
    typeof candidate.requestPermission !== "boolean"
  ) {
    throw new TypeError("requestPermission must be a boolean");
  }
}
