import type { RecorderError } from "@src/errors";
import type { RecordingResult } from "@src/recording";
import type { RecorderSettingsOverrides } from "@src/settings";
import type { SessionStatus } from "@src/session/status";
import type { WarningHandler } from "@src/support/report";

export type { SessionStatus } from "@src/session/status";

/** Options passed when starting a recording session. */
export interface RecorderStartOptions {
  microphoneDeviceId?: string;
  microphoneMuted?: boolean;
  /** Set to false to skip microphone capture entirely (default: true). */
  microphone?: boolean;
  /** Set to false to request video-only screen capture without system audio (default: true). */
  systemAudio?: boolean;
  /** Constraint overrides merged into the default microphone constraints. */
  microphoneConstraints?: MediaTrackConstraints;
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
  /** Receives recoverable capture and encoding warnings instead of console.warn. */
  onWarning?: WarningHandler;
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
