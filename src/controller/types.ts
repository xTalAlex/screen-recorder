import type { RecorderControllerStatus } from "@src/controller/status";
import type { RecorderError } from "@src/errors";
import type { RecordingResult } from "@src/recording/types";
import type { RecorderSettingsOverrides } from "@src/settings/types";

export type { RecorderControllerStatus } from "@src/controller/status";

/** Immutable snapshot of the controller state. */
export interface RecorderSnapshot {
  status: RecorderControllerStatus;
  recordingSupported: boolean | null;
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
  checkBrowserSupport(): boolean | null;
  start(): Promise<boolean>;
  stop(): Promise<void>;
  pause(): void;
  resume(): void;
  togglePause(): void;
  discard(): void;
  dispose(): void;
}
