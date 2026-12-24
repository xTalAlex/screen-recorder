import type { RecorderError, RecorderErrorCode } from "@src/controller/types";

function getErrorName(error: unknown): string {
  const candidate = error as { name?: unknown } | null;
  return typeof candidate?.name === "string" ? candidate.name : "";
}

function getErrorMessage(error: unknown): string {
  let message = "Screen recording failed";
  if (error instanceof Error && error.message) {
    message = error.message;
  } else if (typeof error === "string" && error.trim()) {
    message = error;
  }
  return message;
}

/** Classifies raw capture/encoding errors into stable controller error codes. */
export function getRecorderErrorCode(error: unknown): RecorderErrorCode {
  const name = getErrorName(error);
  let code: RecorderErrorCode = "recording-failed";
  if (name === "NotSupportedError") {
    code = "unsupported";
  } else if (name === "NotAllowedError" || name === "SecurityError") {
    code = "permission-denied";
  } else if (name === "AbortError") {
    code = "cancelled";
  }
  return code;
}

/** Wraps an unknown error into the plain shape exposed in snapshots. */
export function toRecorderError(error: unknown): RecorderError {
  return {
    code: getRecorderErrorCode(error),
    message: getErrorMessage(error),
    cause: error,
  };
}
