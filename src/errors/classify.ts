import type { RecorderError, RecorderErrorClassifier, RecorderErrorCode } from "@src/errors/types";
import { getErrorMessage, getErrorName, isRecorderErrorCode } from "@src/errors/errorShape";
import { reportError } from "@src/support/report";

/** Safely reads a normalized RecorderError without invoking exotic getters twice. */
function readRecorderError(error: unknown): RecorderError | null {
  let normalized: RecorderError | null = null;
  try {
    const candidate = error as { code?: unknown; message?: unknown; cause?: unknown } | null;
    if (isRecorderErrorCode(candidate?.code) && typeof candidate?.message === "string") {
      const code = candidate.code;
      const message = candidate.message;
      normalized =
        candidate.cause === undefined
          ? { code, message }
          : { code, message, cause: candidate.cause };
    }
  } catch {
    normalized = null;
  }
  return normalized;
}

/** Checks whether a value already follows the RecorderError shape. */
export function isRecorderError(error: unknown): error is RecorderError {
  return readRecorderError(error) !== null;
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
  getFallback: () => RecorderErrorCode,
): RecorderErrorCode {
  let code = getFallback();
  try {
    const classified = classify(error);
    if (isRecorderErrorCode(classified)) {
      code = classified;
    } else {
      reportError("Recorder error classifier returned an invalid code", classified);
    }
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
  const normalized = readRecorderError(error);
  let result: RecorderError;
  if (normalized !== null) {
    const source = normalized.cause ?? error;
    const code =
      classify === getRecorderErrorCode
        ? normalized.code
        : classifySafely(classify, source, () => normalized.code);
    result = code === normalized.code ? (error as RecorderError) : { ...normalized, code };
  } else {
    result = {
      code: classifySafely(classify, error, () => getRecorderErrorCode(error)),
      message: getErrorMessage(error),
      cause: error,
    };
  }
  return result;
}
