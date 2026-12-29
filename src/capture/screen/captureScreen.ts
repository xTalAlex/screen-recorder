import {
  createMissingVideoTrackError,
  createRecordingError,
  createUnsupportedBrowserError,
} from "@src/errors";
import { captureMicrophone, prepareCaptureAudio } from "@src/capture/screen/captureAudio";
import { requestScreen } from "@src/capture/screen/requestScreen";
import type { CaptureOptions, ScreenCapture } from "@src/capture/screen/types";
import { cleanupSafely } from "@src/support/safeRun";

/** Throws when the screen video track ended while waiting for other prompts. */
function assertLiveVideoTrack(track: MediaStreamTrack): void {
  if (track.readyState === "ended") {
    throw createRecordingError("Screen capture video track ended");
  }
}

/** Stops every track and closes the mixer context, continuing past failures. */
function releaseCaptureAudio(
  screenStream: MediaStream,
  micStream: MediaStream | null,
  context: AudioContext | null,
): void {
  screenStream.getTracks().forEach((track) => cleanupSafely(() => track.stop()));
  micStream?.getTracks().forEach((track) => cleanupSafely(() => track.stop()));
  if (context !== null) cleanupSafely(() => void context.close().catch(() => {}));
}

/** Rejects contradictory microphone options before prompting for capture. */
function assertCaptureOptions(options: CaptureOptions): void {
  if (options.microphone === false && options.requireMicrophone === true) {
    throw new RangeError("requireMicrophone cannot be true when microphone is false");
  }
}

/** Requests screen + microphone capture and mixes the available audio tracks. */
export async function captureScreen(options: CaptureOptions = {}): Promise<ScreenCapture> {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.mediaDevices?.getDisplayMedia !== "function"
  ) {
    throw createUnsupportedBrowserError("Screen capture is not supported by this browser");
  }
  assertCaptureOptions(options);
  const screenStream = await requestScreen({
    frameRateFps: options.frameRateFps,
    maxVideoWidth: options.maxVideoWidth,
    maxVideoHeight: options.maxVideoHeight,
  });
  let micStream: MediaStream | null = null;
  let audio: { track: MediaStreamTrack | null; context: AudioContext | null } = {
    track: null,
    context: null,
  };
  let released = false;
  const release = () => {
    if (!released) {
      released = true;
      releaseCaptureAudio(screenStream, micStream, audio.context);
    }
  };

  let capture: ScreenCapture;
  try {
    const videoTrack = screenStream.getVideoTracks()[0];
    if (!videoTrack) {
      throw createMissingVideoTrackError();
    }
    micStream = await captureMicrophone(options);
    assertLiveVideoTrack(videoTrack);
    audio = await prepareCaptureAudio(screenStream, micStream, options.onWarning);
    capture = { screenStream, micStream, videoTrack, audioTrack: audio.track, release };
  } catch (error) {
    release();
    throw error;
  }

  return capture;
}
