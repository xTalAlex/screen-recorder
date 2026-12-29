import type { ScreenCapture } from "@src/capture/screen";
import { createRecordingError } from "@src/errors";
import { reportWarning } from "@src/support/report";
import type { WarningHandler } from "@src/support/types";
import { RECORDER_WARNING_FACTORIES } from "@src/support/warnings";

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
    reportWarning(RECORDER_WARNING_FACTORIES["audio-ended-before-fallback"](), onWarning);
    fallback = { ...capture, audioTrack: null };
  }
  return fallback;
}
