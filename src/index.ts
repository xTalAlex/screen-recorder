export { createRecorderController } from "@src/controller";
export type {
  MicrophoneLister,
  RecorderController,
  RecorderControllerOptions,
  RecorderControllerStartOptions,
  RecorderControllerStatus,
  RecorderSnapshot,
} from "@src/controller";
export { getRecorderErrorCode, toRecorderError } from "@src/errors";
export type { RecorderError, RecorderErrorClassifier, RecorderErrorCode } from "@src/errors";
export { isRecordingSupported } from "@src/support";
export { listMicrophones } from "@src/capture/microphones";
export type { ListMicrophonesOptions, MicrophoneDevice } from "@src/capture/microphones";
export type { RecordingResult } from "@src/recording";
export { createRecorderSession } from "@src/session";
export type {
  RecorderSession,
  RecorderSessionOptions,
  RecorderStartOptions,
  SessionStatus,
} from "@src/session";
export {
  AUTO_STOP_SIZE_RATIO,
  DEFAULT_AUDIO_BITRATE_BPS,
  DEFAULT_AUDIO_GAIN,
  DEFAULT_AUDIO_OUTPUT_STEREO,
  DEFAULT_FALLBACK_VIDEO_BITRATE_BPS,
  DEFAULT_FRAME_RATE_FPS,
  DEFAULT_MAX_DURATION_MS,
  DEFAULT_MAX_VIDEO_HEIGHT,
  DEFAULT_MAX_VIDEO_WIDTH,
  DEFAULT_RECORDER_SETTINGS,
  DEFAULT_SIZE_BUDGET_BYTES,
  DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS,
  resolveRecorderSettings,
} from "@src/settings";
export type { RecorderSettings, RecorderSettingsOverrides } from "@src/settings";
export { configureDiagnostics, resetDiagnostics } from "@src/support/diagnostics";
export type {
  DiagnosticHandlers,
  RecorderWarning,
  RecorderWarningCode,
  WarningHandler,
} from "@src/support/types";
