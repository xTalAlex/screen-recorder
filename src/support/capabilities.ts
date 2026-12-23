import { pickMediaRecorderMimeType } from "../recording/fallback/pickMediaRecorderMimeType";

/** Checks whether the browser can capture the screen. */
function hasDisplayMedia(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getDisplayMedia === "function"
  );
}

/** Checks whether the WebCodecs video encoder is available. */
function hasWebCodecs(): boolean {
  const scope =
    typeof globalThis === "undefined"
      ? undefined
      : (globalThis as { VideoEncoder?: unknown });
  return typeof scope?.VideoEncoder === "function";
}

/** Checks whether MediaRecorder can encode at least one supported format. */
function hasMediaRecorder(): boolean {
  return (
    typeof globalThis !== "undefined" &&
    typeof globalThis.MediaRecorder === "function" &&
    pickMediaRecorderMimeType() !== null
  );
}

/** Checks whether the browser can capture and encode a screen recording. */
export function isRecordingSupported(): boolean {
  const contextAllowed =
    typeof globalThis === "undefined" || globalThis.isSecureContext !== false;
  return (
    contextAllowed && hasDisplayMedia() && (hasWebCodecs() || hasMediaRecorder())
  );
}
