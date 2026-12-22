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
