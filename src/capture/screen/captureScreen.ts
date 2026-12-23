import { requestMicrophone } from "@src/capture/microphones";
import { mixAudioTracks } from "@src/capture/audio";
import { requestScreen } from "@src/capture/screen/requestScreen";
import type { CaptureOptions, ScreenCapture } from "@src/capture/screen/types";
import { createUnsupportedBrowserError } from "@src/support/errors";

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
  try {
    micStream = await requestMicrophone(options.microphoneDeviceId);
  } catch (error) {
    if (options.requireMicrophone) {
      screenStream.getTracks().forEach((track) => track.stop());
      throw error;
    }
    options.onMicrophoneError?.(error);
  }

  const audioTracks = [...screenStream.getAudioTracks(), ...(micStream?.getAudioTracks() ?? [])];
  const audio = mixAudioTracks(audioTracks);
  if (audio.context !== null) {
    await audio.context.resume().catch(() => {});
  }

  const videoTrack = screenStream.getVideoTracks()[0];
  let released = false;

  return {
    screenStream,
    micStream,
    videoTrack,
    audioTrack: audio.track,
    release() {
      if (!released) {
        released = true;
        screenStream.getTracks().forEach((track) => track.stop());
        micStream?.getTracks().forEach((track) => track.stop());
        audio.context?.close().catch(() => {});
      }
    },
  };
}
