import type { RecordingResult } from "@src/recording/types";
import type { RecorderSettingsOverrides } from "@src/settings/types";

/** High-level lifecycle status exposed by the recorder controller. */
export type RecorderControllerStatus =
  "idle" | "requesting" | "recording" | "paused" | "stopping" | "stopped" | "error" | "disposed";

/** Stable error codes for recorder controller failures. */
export type RecorderErrorCode =
  "unsupported" | "permission-denied" | "cancelled" | "recording-failed";

/** Plain error object exposed in controller snapshots. */
export interface RecorderError {
  code: RecorderErrorCode;
  message: string;
  cause?: unknown;
}

/** Immutable snapshot of the controller state. */
export interface RecorderSnapshot {
  status: RecorderControllerStatus;
  elapsedMs: number;
  result: RecordingResult | null;
  error: RecorderError | null;
}

/** Options for creating a recorder controller. */
export interface RecorderControllerOptions extends RecorderSettingsOverrides {}

/** Framework-agnostic store and actions for a screen recorder. */
export interface RecorderController {
  getSnapshot(): RecorderSnapshot;
  subscribe(listener: () => void): () => void;
  start(): Promise<boolean>;
  stop(): Promise<void>;
  pause(): void;
  resume(): void;
  togglePause(): void;
  discard(): void;
  dispose(): void;
}
