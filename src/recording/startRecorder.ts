import { createMediaRecorderRecording } from "@src/recording/media-recorder/createMediaRecorderRecording";
import type { ScreenCapture } from "@src/capture/screen";
import type { ActiveRecording, RecorderOptions } from "@src/recording/types";
import { prepareFallbackCapture } from "@src/recording/prepareFallback";
import { createWebCodecsRecording } from "@src/recording/webcodecs/createWebCodecsRecording";
import { validateCapture } from "@src/recording/validateCapture";
import { reportWarning } from "@src/support/report";

/** Starts recording with WebCodecs when available, otherwise MediaRecorder. */
export async function startRecorder(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): Promise<ActiveRecording> {
  validateCapture(capture);
  let hasWebCodecs = false;
  if (typeof globalThis !== "undefined" && typeof globalThis.VideoEncoder === "function") {
    hasWebCodecs = capture.audioTrack === null || typeof globalThis.AudioEncoder === "function";
  }
  let recording: ActiveRecording | null = null;
  let reason = "WebCodecs encoding is unavailable";
  let cause: unknown;

  if (hasWebCodecs) {
    try {
      recording = await createWebCodecsRecording(capture, options);
      if (recording === null) reason = "No compatible WebCodecs codec pair is available";
    } catch (error) {
      reason = "WebCodecs recording failed";
      cause = error;
      recording = null;
    }
  }

  if (recording === null) {
    const fallbackCapture = prepareFallbackCapture(capture, options.onWarning, cause);
    reportWarning(
      "media-recorder-fallback",
      `${reason}; using MediaRecorder fallback without resolution scaling, frame-rate encoding or keyframe settings`,
      cause,
      options.onWarning,
    );
    recording = createMediaRecorderRecording(fallbackCapture, options);
  }

  return recording;
}
