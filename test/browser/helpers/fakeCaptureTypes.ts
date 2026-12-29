export interface FakeCaptureOptions {
  width?: number;
  height?: number;
  fps?: number;
  audio?: boolean;
  microphone?: boolean;
  noise?: boolean;
}

export interface CleanupHolder {
  __fakeCaptureCleanup?: () => void;
  __fakeCaptureEndShare?: () => void;
}
