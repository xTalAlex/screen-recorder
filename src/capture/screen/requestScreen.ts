import { DEFAULT_FRAME_RATE_FPS } from "@src/settings";

/** Options that shape the browser screen-capture request. */
export interface ScreenRequestOptions {
  frameRateFps?: number;
  maxVideoWidth?: number;
  maxVideoHeight?: number;
  systemAudio?: boolean;
}

/** Builds video constraints including optional downscale limits. */
function buildVideoConstraints(options: ScreenRequestOptions): MediaTrackConstraints {
  const frameRateFps = options.frameRateFps ?? DEFAULT_FRAME_RATE_FPS;
  const constraints: MediaTrackConstraints = {
    frameRate: { ideal: frameRateFps, max: frameRateFps },
  };
  if (options.maxVideoWidth !== undefined) {
    constraints.width = { ideal: options.maxVideoWidth, max: options.maxVideoWidth };
  }
  if (options.maxVideoHeight !== undefined) {
    constraints.height = { ideal: options.maxVideoHeight, max: options.maxVideoHeight };
  }
  return constraints;
}

/** Requests screen capture with the configured frame rate and size hints. */
export async function requestScreen(options: ScreenRequestOptions = {}): Promise<MediaStream> {
  return navigator.mediaDevices.getDisplayMedia({
    video: buildVideoConstraints(options),
    audio: options.systemAudio !== false,
  });
}
