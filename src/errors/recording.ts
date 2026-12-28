/** Creates a recording error, preserving the original cause when known. */
export function createRecordingError(message: string, cause?: unknown): Error {
  const error = new Error(message);
  if (cause !== undefined) (error as Error & { cause?: unknown }).cause = cause;
  return error;
}

/** Creates a generic recording failure. */
export function createRecordingFailedError(cause?: unknown): Error {
  return createRecordingError("Screen recording failed", cause);
}

/** Creates an internal stop failure tagged as a cancelled operation. */
export function createRecordingCancelledError(): Error {
  const error = createRecordingError("Screen recording was cancelled");
  error.name = "AbortError";
  return error;
}
