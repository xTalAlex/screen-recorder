import type { WarningHandler } from "@src/support/types";

/** Options for capturing a screen recording. */
export interface CaptureOptions {
  microphoneDeviceId?: string;
  frameRateFps?: number;
  /** Maximum requested capture width; the browser may choose a smaller size. */
  maxVideoWidth?: number;
  /** Maximum requested capture height; the browser may choose a smaller size. */
  maxVideoHeight?: number;
  /** Master audio gain applied before the limiter and encoder (default: 0.7). */
  audioGain?: number;
  /** Encode stereo audio; set false to downmix to mono in Web Audio (default: true). */
  audioOutputStereo?: boolean;
  /** Set to false to skip microphone capture entirely (default: true). */
  microphone?: boolean;
  /** Set to false to request video-only screen capture without system audio (default: true). */
  systemAudio?: boolean;
  /** Constraint overrides merged into the default microphone constraints. */
  microphoneConstraints?: MediaTrackConstraints;
  /** Fails capture when microphone access fails instead of continuing silent. */
  requireMicrophone?: boolean;
  /** Called when optional microphone capture fails. */
  onMicrophoneError?: (error: unknown) => void;
  /** Receives recoverable capture warnings instead of console.warn. */
  onWarning?: WarningHandler;
}

/** Screen and microphone streams captured from the browser. */
export interface ScreenCapture {
  screenStream: MediaStream;
  micStream: MediaStream | null;
  videoTrack: MediaStreamTrack;
  audioTrack: MediaStreamTrack | null;
  /** Stops all captured tracks and closes internal audio resources. */
  release(): void;
}
