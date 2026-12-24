import type { RecorderError } from "@src/errors";
import type { RecordingResult } from "@src/recording";
import type { RecorderSettingsOverrides } from "@src/settings";

/** Lifecycle status of a recorder session. */
export type SessionStatus = "idle" | "beginning" | "recording" | "paused" | "ending" | "disposed";

/** Options passed when starting a recording session. */
export interface RecorderStartOptions {
  microphoneDeviceId?: string;
  microphoneMuted?: boolean;
  /** Fails start when microphone capture is unavailable. */
  requireMicrophone?: boolean;
  /** Called when optional microphone capture fails and recording continues. */
  onMicrophoneError?: (error: RecorderError) => void;
}

/** Options for creating a recorder session and configuring its limits. */
export interface RecorderSessionOptions extends RecorderSettingsOverrides {
  onElapsed(ms: number): void;
  onStopped(result: RecordingResult): void;
  onError(error: RecorderError): void;
  /** Called whenever the session lifecycle status changes. */
  onStateChange?(status: SessionStatus): void;
}

/** Handle to a screen recording session. */
export interface RecorderSession {
  start(options?: RecorderStartOptions): Promise<boolean>;
  stop(): Promise<void>;
  pause(): void;
  resume(): void;
  setMicrophoneMuted(muted: boolean): void;
  getStatus(): SessionStatus;
  dispose(): void;
}
