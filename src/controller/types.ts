import type { ListMicrophonesOptions, MicrophoneDevice } from "@src/capture/microphones/types";
import type { RecorderControllerStatus } from "@src/controller/status";
import type { RecorderError } from "@src/errors";
import type { RecordingResult } from "@src/recording/types";
import type { RecorderSettingsOverrides } from "@src/settings/types";

export type { RecorderControllerStatus } from "@src/controller/status";

/** Loads available microphone devices. */
export type MicrophoneLister = (options?: ListMicrophonesOptions) => Promise<MicrophoneDevice[]>;

/** Immutable snapshot of the controller state. */
export interface RecorderSnapshot {
  status: RecorderControllerStatus;
  recordingSupported: boolean | null;
  elapsedMs: number;
  microphones: MicrophoneDevice[];
  microphonesLoading: boolean;
  microphonesError: RecorderError | null;
  result: RecordingResult | null;
  error: RecorderError | null;
}

/** Options for creating a recorder controller. */
export interface RecorderControllerOptions extends RecorderSettingsOverrides {
  defaultMicrophoneLabelPrefix?: string;
  /** Custom microphone loader (default: listMicrophones). */
  listMicrophones?: MicrophoneLister;
}

/** Framework-agnostic store and actions for a screen recorder. */
export interface RecorderController {
  getSnapshot(): RecorderSnapshot;
  subscribe(listener: () => void): () => void;
  checkBrowserSupport(): boolean | null;
  loadMicrophones(): Promise<void>;
  start(): Promise<boolean>;
  stop(): Promise<void>;
  pause(): void;
  resume(): void;
  togglePause(): void;
  discard(): void;
  dispose(): void;
}
