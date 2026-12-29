import type { RecorderErrorCode } from "@src/errors/types";

/** Supported public recorder error codes. */
export const RECORDER_ERROR_CODES = new Set<RecorderErrorCode>([
  "unsupported",
  "permission-denied",
  "cancelled",
  "recording-failed",
]);

/** Checks whether a value is a supported recorder error code. */
export function isRecorderErrorCode(value: unknown): value is RecorderErrorCode {
  return typeof value === "string" && RECORDER_ERROR_CODES.has(value as RecorderErrorCode);
}

/** Reads an error name without letting exotic getters break classification. */
export function getErrorName(error: unknown): string {
  let name = "";
  try {
    const candidate = error as { name?: unknown } | null;
    if (typeof candidate?.name === "string") name = candidate.name;
  } catch {
    name = "";
  }
  return name;
}

/** Reads a human-readable error message without letting getters throw. */
export function getErrorMessage(error: unknown): string {
  let message = "Screen recording failed";
  try {
    if (error instanceof Error && error.message) {
      message = error.message;
    } else if (typeof error === "string" && error.trim()) {
      message = error;
    }
  } catch {
    message = "Screen recording failed";
  }
  return message;
}
