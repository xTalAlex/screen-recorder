import { DEFAULT_FRAME_RATE_FPS } from "../../settings";
import { mixAudioTracks } from "./audioMixer";
import type { CaptureOptions, ScreenCapture } from "../types";

/** Builds microphone constraints with the optional device selection. */
function buildMicrophoneConstraints(deviceId?: string): MediaTrackConstraints {
  const constraints: MediaTrackConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };
  if (deviceId) constraints.deviceId = { exact: deviceId };
  return constraints;
}

/** Requests screen + microphone capture and mixes the available audio tracks. */
export async function captureScreen(
  options: CaptureOptions = {},
): Promise<ScreenCapture> {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.mediaDevices?.getDisplayMedia !== "function"
  ) {
    throw new Error("Screen capture is not supported by this browser");
  }

  const frameRateFps = options.frameRateFps ?? DEFAULT_FRAME_RATE_FPS;
  const screenStream = await navigator.mediaDevices.getDisplayMedia({
    video: {
      frameRate: { ideal: frameRateFps, max: frameRateFps * 2 },
    },
    audio: true,
  });

  let micStream: MediaStream | null = null;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: buildMicrophoneConstraints(options.microphoneDeviceId),
    });
  } catch (error) {
    if (options.requireMicrophone) {
      screenStream.getTracks().forEach((track) => track.stop());
      throw error;
    }
    options.onMicrophoneError?.(error);
    micStream = null;
  }

  const audioTracks = [
    ...screenStream.getAudioTracks(),
    ...(micStream?.getAudioTracks() ?? []),
  ];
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
