import type { RecorderError, RecorderErrorClassifier, RecorderErrorCode } from "@src/errors/types";
import { reportError } from "@src/support/report";

const RECORDER_ERROR_CODES = new Set<RecorderErrorCode>([
  "unsupported",
  "permission-denied",
  "cancelled",
  "recording-failed",
]);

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

/** Checks whether a value already follows the RecorderError shape. */
export function isRecorderError(error: unknown): error is RecorderError {
  const candidate = error as { code?: unknown; message?: unknown } | null;
  return (
    typeof candidate?.code === "string" &&
    RECORDER_ERROR_CODES.has(candidate.code as RecorderErrorCode) &&
    typeof candidate.message === "string"
  );
}

/** Classifies raw capture/encoding errors into stable recorder error codes. */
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

/** Applies a classifier without letting its failure break error reporting. */
function classifySafely(
  classify: RecorderErrorClassifier,
  error: unknown,
  fallback: RecorderErrorCode,
): RecorderErrorCode {
  let code = fallback;
  try {
    code = classify(error);
  } catch (classifierError) {
    reportError("Recorder error classifier failed", classifierError);
  }
  return code;
}

/** Wraps an unknown error into the plain shape exposed by recorder APIs. */
export function toRecorderError(
  error: unknown,
  classify: RecorderErrorClassifier = getRecorderErrorCode,
): RecorderError {
  let result: RecorderError;
  if (isRecorderError(error)) {
    const code =
      classify === getRecorderErrorCode
        ? error.code
        : classifySafely(classify, error.cause ?? error, error.code);
    result = code === error.code ? error : { ...error, code };
  } else {
    result = {
      code: classifySafely(classify, error, getRecorderErrorCode(error)),
      message: getErrorMessage(error),
      cause: error,
    };
  }
  return result;
}
