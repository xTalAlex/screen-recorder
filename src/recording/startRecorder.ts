import { createMediaRecorderRecording } from "@src/recording/media-recorder/createMediaRecorderRecording";
import type { ScreenCapture } from "@src/capture/screen";
import type { ActiveRecording, RecorderOptions } from "@src/recording/types";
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

  if (hasWebCodecs) {
    try {
      recording = await createWebCodecsRecording(capture, options);
      if (recording === null) {
        reportWarning(
          "No compatible WebCodecs codec pair is available, using MediaRecorder fallback",
          undefined,
          options.onWarning,
        );
      }
    } catch (error) {
      reportWarning("WebCodecs recording failed, using fallback", error, options.onWarning);
      recording = null;
    }
  }

  if (recording === null) {
    validateCapture(capture);
    reportWarning(
      "MediaRecorder fallback ignores resolution scaling, frame-rate encoding and keyframe settings",
      undefined,
      options.onWarning,
    );
    recording = createMediaRecorderRecording(capture, options);
  }

  return recording;
}
