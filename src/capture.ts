import { DEFAULT_FRAME_RATE_FPS } from "./settings";

/** Options for capturing a screen recording. */
export interface CaptureOptions {
  microphoneDeviceId?: string;
  frameRateFps?: number;
}

/** Screen and microphone streams captured from the browser. */
export interface ScreenCapture {
  screenStream: MediaStream;
  micStream: MediaStream | null;
  videoTrack: MediaStreamTrack;
  audioTrack: MediaStreamTrack | null;
  release(): void;
}

interface MixedAudio {
  track: MediaStreamTrack | null;
  context: AudioContext | null;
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

/** Mixes system and microphone audio tracks into a single track. */
function mixAudioTracks(tracks: MediaStreamTrack[]): MixedAudio {
  let result: MixedAudio = { track: null, context: null };

  if (tracks.length === 1) {
    result = { track: tracks[0], context: null };
  } else if (tracks.length > 1) {
    try {
      const context = new AudioContext();
      const destination = context.createMediaStreamDestination();

      tracks.forEach((track) => {
        const source = context.createMediaStreamSource(
          new MediaStream([track]),
        );
        source.connect(destination);
      });

      result = {
        track: destination.stream.getAudioTracks()[0] ?? null,
        context,
      };
    } catch (error) {
      console.warn("Failed to mix audio tracks, using first track", error);
      result = { track: tracks[0], context: null };
    }
  }

  return result;
}

/** Requests screen + microphone capture and mixes the available audio tracks. */
export async function captureScreen(
  options: CaptureOptions = {},
): Promise<ScreenCapture> {
  const frameRateFps = options.frameRateFps ?? DEFAULT_FRAME_RATE_FPS;
  const screenStream = await navigator.mediaDevices.getDisplayMedia({
    video: {
      frameRate: { ideal: frameRateFps, max: frameRateFps * 2 },
    },
    audio: true,
  });

  const audioConstraints: MediaTrackConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };
  if (options.microphoneDeviceId) {
    audioConstraints.deviceId = { exact: options.microphoneDeviceId };
  }

  let micStream: MediaStream | null = null;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints,
    });
  } catch {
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
