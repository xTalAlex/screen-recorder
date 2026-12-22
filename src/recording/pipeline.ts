import type { ScreenCapture } from "../capture";
import { createMediaRecorderRecording } from "./fallback/createMediaRecorderRecording";
import type { ActiveRecording, RecorderOptions } from "./types";
import { createWebCodecsRecording } from "./webcodecs/createWebCodecsRecording";

/** Starts recording with WebCodecs when available, otherwise MediaRecorder. */
export async function startRecorder(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): Promise<ActiveRecording> {
  const hasWebCodecs =
    typeof globalThis !== "undefined" &&
    "VideoEncoder" in globalThis &&
    (capture.audioTrack === null || "AudioEncoder" in globalThis);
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
