/** Creates the failure used when a screen stream has no video track. */
export function createMissingVideoTrackError(): Error {
  return new Error("Screen stream does not contain a video track");
}

/** Checks whether an error comes from the user cancelling the share picker. */
export function isCaptureCancelled(error: unknown): boolean {
  const name = (error as { name?: string } | null)?.name;
  return name === "NotAllowedError" || name === "AbortError";
}

/** Checks whether an error indicates a missing or stale selected device. */
export function isDeviceSelectionError(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === "OverconstrainedError" || name === "NotFoundError";
}

/** Checks whether an error means the user denied a media permission. */
export function isPermissionDenied(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === "NotAllowedError" || name === "SecurityError";
}
