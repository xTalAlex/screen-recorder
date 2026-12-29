import type {
  BufferTarget,
  MediaStreamAudioTrackSource,
  MediaStreamVideoTrackSource,
  Output,
} from "mediabunny";

import type { RecorderSettings } from "@src/settings";
import type { ElapsedStopwatch } from "@src/clock";
import type { RecorderOptions, RecordingResult } from "@src/recording/types";

/** Active mediabunny output and sources plus any asynchronous encoder error. */
export interface RecordingOutput {
  output: Output;
  target: BufferTarget;
  videoSource: MediaStreamVideoTrackSource;
  audioSource: MediaStreamAudioTrackSource | null;
  getError(): Error | null;
}

/** Options for creating the mediabunny output and track sources. */
export interface RecordingOutputOptions {
  width: number;
  height: number;
  hasAudio: boolean;
  settings: RecorderSettings;
  recorderOptions: RecorderOptions;
  startTimeoutMs?: number;
}

/** Dependencies required to control a WebCodecs recording. */
export interface WebCodecsControlDeps {
  output: Output;
  target: BufferTarget;
  videoSource: MediaStreamVideoTrackSource;
  audioSource: MediaStreamAudioTrackSource | null;
  elapsed: ElapsedStopwatch;
  getError(): Error | null;
}

/** Shared state used by the WebCodecs recording controls. */
export interface WebCodecsControlState {
  stopPromise: Promise<RecordingResult> | null;
  cancelPromise: Promise<void> | null;
  cancelled: boolean;
  paused: boolean;
}

/** Track dimensions and recording settings used to configure sources. */
export interface SourceConfig {
  width: number;
  height: number;
  hasAudio: boolean;
  settings: RecorderSettings;
}
