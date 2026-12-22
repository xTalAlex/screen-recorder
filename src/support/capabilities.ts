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
  if (typeof globalThis === "undefined") return false;
  if (typeof globalThis.VideoEncoder === "function") return true;
  return false;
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
  if (
    typeof globalThis !== "undefined" &&
    globalThis.isSecureContext === false
  ) {
    return false;
  }
  return hasDisplayMedia() && (hasWebCodecs() || hasMediaRecorder());
}
