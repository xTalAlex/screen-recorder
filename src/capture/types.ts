/** Options for capturing a screen recording. */
export interface CaptureOptions {
  microphoneDeviceId?: string;
  frameRateFps?: number;
  /** Fails capture when microphone access fails instead of continuing silent. */
  requireMicrophone?: boolean;
  /** Called when optional microphone capture fails. */
  onMicrophoneError?: (error: unknown) => void;
}

/** Screen and microphone streams captured from the browser. */
export interface ScreenCapture {
  screenStream: MediaStream;
  micStream: MediaStream | null;
  videoTrack: MediaStreamTrack;
  audioTrack: MediaStreamTrack | null;
  release(): void;
}
