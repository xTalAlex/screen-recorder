import type { RecordingResult } from "../recording";
import type { RecorderSettingsOverrides } from "../settings";

/** Options passed when starting a recording session. */
export interface RecorderStartOptions {
  microphoneDeviceId?: string;
  microphoneMuted?: boolean;
}

/** Options for creating a recorder session and configuring its limits. */
export interface RecorderSessionOptions extends RecorderSettingsOverrides {
  onElapsed(ms: number): void;
  onStopped(result: RecordingResult): void;
  onError(error: unknown): void;
}

/** Handle to a screen recording session. */
export interface RecorderSession {
  start(options?: RecorderStartOptions): Promise<boolean>;
  stop(): Promise<void>;
  pause(): void;
  resume(): void;
  setMicrophoneMuted(muted: boolean): void;
  dispose(): void;
}
