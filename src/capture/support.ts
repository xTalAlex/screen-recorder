/** Checks whether the browser can capture the screen and encode video. */
export function isRecordingSupported(): boolean {
  const hasDisplayMedia =
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getDisplayMedia === "function";
  const hasEncoder =
    typeof globalThis !== "undefined" &&
    ("VideoEncoder" in globalThis || "MediaRecorder" in globalThis);
  return hasDisplayMedia && hasEncoder;
}

/** Checks whether an error comes from the user cancelling the share picker. */
export function isCaptureCancelled(error: unknown): boolean {
  const name = (error as { name?: string } | null)?.name;
  return name === "NotAllowedError" || name === "AbortError";
}
