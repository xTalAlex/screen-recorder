import { requestMicrophone } from "@src/capture/microphones";
import { mixAudioTracks } from "@src/capture/audio";
import { requestScreen } from "@src/capture/screen/requestScreen";
import type { CaptureOptions, ScreenCapture } from "@src/capture/screen/types";
import { createMissingVideoTrackError, createUnsupportedBrowserError } from "@src/errors";
import { invokeCallback } from "@src/support/callbacks";
import { reportWarning } from "@src/support/report";
import { cleanupSafely } from "@src/support/safeRun";

/** Acquires optional microphone audio, reporting failures unless it is required. */
async function captureMicrophone(options: CaptureOptions): Promise<MediaStream | null> {
  let micStream: MediaStream | null = null;
  if (options.microphone === false) return micStream;
  try {
    micStream = await requestMicrophone(options.microphoneDeviceId, options.microphoneConstraints);
  } catch (error) {
    if (options.requireMicrophone) {
      throw error;
    }
    invokeCallback(() => options.onMicrophoneError?.(error));
  }
  return micStream;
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

/** Requests screen + microphone capture and mixes the available audio tracks. */
export async function captureScreen(options: CaptureOptions = {}): Promise<ScreenCapture> {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.mediaDevices?.getDisplayMedia !== "function"
  ) {
    throw createUnsupportedBrowserError("Screen capture is not supported by this browser");
  }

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
    const audioTracks = [...screenStream.getAudioTracks(), ...(micStream?.getAudioTracks() ?? [])];
    audio = mixAudioTracks(audioTracks, options.onWarning);
    await audio.context?.resume().catch((error) => {
      reportWarning(
        "Audio context could not resume; recording may be silent",
        error,
        options.onWarning,
      );
    });
    capture = { screenStream, micStream, videoTrack, audioTrack: audio.track, release };
  } catch (error) {
    release();
    throw error;
  }

  return capture;
}
