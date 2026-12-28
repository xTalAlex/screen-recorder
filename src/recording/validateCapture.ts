import type { ScreenCapture } from "@src/capture/screen";
import { createRecordingError } from "@src/errors";

/** Checks that a capture exposes live tracks of the expected kinds. */
function isUsableTrack(track: MediaStreamTrack | null, kind: "audio" | "video"): boolean {
  return track === null || (track.kind === kind && track.readyState !== "ended");
}

/** Validates capture tracks before handing them to an encoder. */
export function validateCapture(capture: ScreenCapture): void {
  const validVideo =
    capture.videoTrack.kind === "video" && capture.videoTrack.readyState !== "ended";
  if (!validVideo || !isUsableTrack(capture.audioTrack, "audio")) {
    throw createRecordingError("Screen capture tracks are not live");
  }
}
