import { getErrorName } from "@src/errors/errorShape";

const nonCancellableErrors = new WeakSet<object>();

/** Marks an error that must reject start instead of resolving like a cancelled picker. */
export function markCaptureFailure<T>(error: T): T {
  if ((typeof error === "object" && error !== null) || typeof error === "function") {
    nonCancellableErrors.add(error as object);
  }
  return error;
}

/** Creates the failure used when a screen stream has no video track. */
export function createMissingVideoTrackError(): Error {
  return new Error("Screen stream does not contain a video track");
}

/** Checks whether an error comes from the user cancelling the share picker. */
export function isCaptureCancelled(error: unknown): boolean {
  let cancelled = false;
  if (!(typeof error === "object" && error !== null && nonCancellableErrors.has(error))) {
    const name = getErrorName(error);
    cancelled = name === "NotAllowedError" || name === "AbortError";
  }
  return cancelled;
}

/** Checks whether an error indicates a missing or stale selected device. */
export function isDeviceSelectionError(error: unknown): boolean {
  const name = getErrorName(error);
  return name === "OverconstrainedError" || name === "NotFoundError";
}

/** Checks whether an error means the user denied a media permission. */
export function isPermissionDenied(error: unknown): boolean {
  const name = getErrorName(error);
  return name === "NotAllowedError" || name === "SecurityError";
}
