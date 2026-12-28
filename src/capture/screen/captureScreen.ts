import { requestMicrophone } from "@src/capture/microphones";
import { mixAudioTracks } from "@src/capture/audio";
import { requestScreen } from "@src/capture/screen/requestScreen";
import type { CaptureOptions, ScreenCapture } from "@src/capture/screen/types";
import { createMissingVideoTrackError, createUnsupportedBrowserError } from "@src/errors";

/** Acquires optional microphone audio, reporting failures unless it is required. */
async function captureMicrophone(options: CaptureOptions): Promise<MediaStream | null> {
  let micStream: MediaStream | null = null;
  try {
    micStream = await requestMicrophone(options.microphoneDeviceId);
  } catch (error) {
    if (options.requireMicrophone) {
      throw error;
    }
    options.onMicrophoneError?.(error);
  }
  return micStream;
}

/** Requests screen + microphone capture and mixes the available audio tracks. */
export async function captureScreen(options: CaptureOptions = {}): Promise<ScreenCapture> {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.mediaDevices?.getDisplayMedia !== "function"
  ) {
    throw createUnsupportedBrowserError("Screen capture is not supported by this browser");
  }

  const screenStream = await requestScreen(options.frameRateFps);
  let micStream: MediaStream | null = null;
  let audio: { track: MediaStreamTrack | null; context: AudioContext | null } = {
    track: null,
    context: null,
  };
  let released = false;
  const release = () => {
    if (!released) {
      released = true;
      screenStream.getTracks().forEach((track) => track.stop());
      micStream?.getTracks().forEach((track) => track.stop());
      audio.context?.close().catch(() => {});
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
    audio = mixAudioTracks(audioTracks);
    await audio.context?.resume().catch(() => {});
    capture = { screenStream, micStream, videoTrack, audioTrack: audio.track, release };
  } catch (error) {
    release();
    throw error;
  }

  return capture;
}
