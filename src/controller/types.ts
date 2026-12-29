import type { ListMicrophonesOptions, MicrophoneDevice } from "@src/capture/microphones/types";
import type { RecorderControllerStatus } from "@src/controller/status";
import type { RecorderError, RecorderErrorClassifier } from "@src/errors";
import type { RecordingResult } from "@src/recording/types";
import type { RecorderSettingsOverrides } from "@src/settings/types";
import type { RecorderStartOptions } from "@src/session/types";
import type { WarningHandler } from "@src/support/report";

export type { RecorderControllerStatus } from "@src/controller/status";

/** Loads available microphone devices. */
export type MicrophoneLister = (options?: ListMicrophonesOptions) => Promise<MicrophoneDevice[]>;

/** Immutable snapshot of the controller state. */
export interface RecorderSnapshot {
  status: RecorderControllerStatus;
  recordingSupported: boolean | null;
  elapsedMs: number;
  microphoneMuted: boolean;
  selectedMicrophoneId: string;
  microphones: MicrophoneDevice[];
  microphonesLoading: boolean;
  microphonesError: RecorderError | null;
  result: RecordingResult | null;
  previewUrl: string | null;
  error: RecorderError | null;
}

/** Options for creating a recorder controller. */
export interface RecorderControllerOptions extends RecorderSettingsOverrides {
  defaultMicrophoneLabelPrefix?: string;
  /** Creates and revokes preview object URLs for finished recordings (default: false). */
  preview?: boolean;
  /** Custom microphone loader (default: listMicrophones). */
  listMicrophones?: MicrophoneLister;
  /** Initial microphone device selection. */
  selectedMicrophoneId?: string;
  /** Initial microphone mute state. */
  microphoneMuted?: boolean;
  /** Default value for the microphone opt-in when starting (default: true). */
  microphone?: boolean;
  /** Default for system audio capture when starting (default: true). */
  systemAudio?: boolean;
  /** Default value for requireMicrophone when starting. */
  requireMicrophone?: boolean;
  /** Default callback when optional microphone capture fails. */
  onMicrophoneError?: (error: RecorderError) => void;
  /** Called after a recording stops successfully. */
  onStopped?: (result: RecordingResult) => void;
  /** Called when starting, recording, stopping or loading microphones fails. */
  onError?: (error: RecorderError) => void;
  /** Custom error classifier (default: getRecorderErrorCode). */
  classifyError?: RecorderErrorClassifier;
  /** Receives recoverable capture and encoding warnings instead of console.warn. */
  onWarning?: WarningHandler;
}

/** Per-start options; microphone and mute overrides update controller state. */
export type RecorderControllerStartOptions = RecorderStartOptions;

/** Framework-agnostic store and actions for a screen recorder. */
export interface RecorderController {
  getSnapshot(): RecorderSnapshot;
  subscribe(listener: () => void): () => void;
  checkBrowserSupport(): boolean | null;
  loadMicrophones(options?: ListMicrophonesOptions): Promise<void>;
  setSelectedMicrophoneId(deviceId: string): void;
  setMicrophoneMuted(muted: boolean): void;
  start(options?: RecorderControllerStartOptions): Promise<boolean>;
  stop(): Promise<void>;
  pause(): void;
  resume(): void;
  togglePause(): void;
  discard(): void;
  dispose(): void;
}
