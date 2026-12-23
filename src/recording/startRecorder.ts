import { createMediaRecorderRecording } from "./media-recorder/createMediaRecorderRecording";
import type { ScreenCapture } from "../capture/screen";
import type { ActiveRecording, RecorderOptions } from "./types";
import { createWebCodecsRecording } from "./webcodecs/createWebCodecsRecording";

/** Starts recording with WebCodecs when available, otherwise MediaRecorder. */
export async function startRecorder(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): Promise<ActiveRecording> {
  let hasWebCodecs = false;
  if (
    typeof globalThis !== "undefined" &&
    typeof globalThis.VideoEncoder === "function"
  ) {
    hasWebCodecs =
      capture.audioTrack === null ||
      typeof globalThis.AudioEncoder === "function";
  }
  let recording: ActiveRecording | null = null;

  if (hasWebCodecs) {
    try {
      recording = await createWebCodecsRecording(capture, options);
    } catch (error) {
      console.warn("WebCodecs recording failed, using fallback", error);
      recording = null;
    }
  }

  if (recording === null) {
    recording = createMediaRecorderRecording(capture, options);
  }

  return recording;
}
