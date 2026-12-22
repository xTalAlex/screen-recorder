import { DEFAULT_FRAME_RATE_FPS } from "./settings";

/** Options for capturing a screen recording. */
export interface CaptureOptions {
  frameRateFps?: number;
}

/** Screen stream captured from the browser. */
export interface ScreenCapture {
  screenStream: MediaStream;
  videoTrack: MediaStreamTrack;
  release(): void;
}

/** Checks whether the browser can capture the screen and encode video. */
export function isRecordingSupported(): boolean {
  const hasDisplayMedia =
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getDisplayMedia === "function";
  const hasEncoder =
    typeof globalThis !== "undefined" &&
    ("VideoEncoder" in globalThis || "MediaRecorder" in globalThis);
  return hasDisplayMedia && hasEncoder;
}

/** Checks whether an error comes from the user cancelling the share picker. */
export function isCaptureCancelled(error: unknown): boolean {
  const name = (error as { name?: string } | null)?.name;
  return name === "NotAllowedError" || name === "AbortError";
}

/** Requests screen capture and returns the screen stream and video track. */
export async function captureScreen(
  options: CaptureOptions = {},
): Promise<ScreenCapture> {
  const frameRateFps = options.frameRateFps ?? DEFAULT_FRAME_RATE_FPS;
  const screenStream = await navigator.mediaDevices.getDisplayMedia({
    video: {
      frameRate: { ideal: frameRateFps, max: frameRateFps * 2 },
    },
  });
  const videoTrack = screenStream.getVideoTracks()[0];
  let released = false;

  return {
    screenStream,
    videoTrack,
    release() {
      if (!released) {
        released = true;
        screenStream.getTracks().forEach((track) => track.stop());
      }
    },
  };
}
