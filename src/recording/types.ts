import type { RecorderSettingsOverrides } from "@src/settings";
import type { WarningHandler } from "@src/support/report";

/** Result of a completed screen recording. */
export interface RecordingResult {
  blob: Blob;
  mimeType: string;
  durationMs: number;
}

/** Callbacks and settings used by the recording pipeline. */
export interface RecorderOptions {
  settings?: RecorderSettingsOverrides;
  /** Called when encoding fails; the caller should stop/cancel the recording. */
  onError?: (error: Error) => void;
  /** Called once when the encoded output reaches the size budget threshold. */
  onSizeLimit?: () => void;
  /** Receives recoverable encoding warnings instead of console.warn. */
  onWarning?: WarningHandler;
}

/**
 * Handle to an active recording that can be stopped or cancelled.
 * Recordings never stop capture tracks: release them through the capture.
 */
export interface ActiveRecording {
  mode: "webcodecs" | "mediarecorder";
  stop(): Promise<RecordingResult>;
  cancel(): Promise<void>;
  pause(): void;
  resume(): void;
}
