import type { ScreenCapture } from "@src/capture/screen";
import { createRecordingError } from "@src/errors";
import { reportWarning } from "@src/support/report";
import type { WarningHandler } from "@src/support/types";

/** Validates video for fallback and drops an audio track that ended meanwhile. */
export function prepareFallbackCapture(
  capture: ScreenCapture,
  onWarning?: WarningHandler,
  cause?: unknown,
): ScreenCapture {
  const videoLive =
    capture.videoTrack.kind === "video" && capture.videoTrack.readyState !== "ended";
  if (!videoLive) throw createRecordingError("Screen capture video track ended", cause);
  const audioLive =
    capture.audioTrack === null ||
    (capture.audioTrack.kind === "audio" && capture.audioTrack.readyState !== "ended");
  let fallback = capture;
  if (!audioLive) {
    reportWarning(
      "audio-ended-before-fallback",
      "Audio track ended before MediaRecorder fallback; continuing video-only",
      undefined,
      onWarning,
    );
    fallback = { ...capture, audioTrack: null };
  }
  return fallback;
}
