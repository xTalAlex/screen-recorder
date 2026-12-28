/** Checks whether an error comes from the user cancelling the share picker. */
export function isCaptureCancelled(error: unknown): boolean {
  const name = (error as { name?: string } | null)?.name;
  return name === "NotAllowedError" || name === "AbortError";
}
