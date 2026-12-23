import { DEFAULT_FRAME_RATE_FPS } from "../../settings";

/** Requests screen capture with the configured frame rate. */
export async function requestScreen(
  frameRateFps = DEFAULT_FRAME_RATE_FPS,
): Promise<MediaStream> {
  return navigator.mediaDevices.getDisplayMedia({
    video: {
      frameRate: { ideal: frameRateFps, max: frameRateFps * 2 },
    },
    audio: true,
  });
}
