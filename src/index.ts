export { isRecordingSupported } from "./support";
export type { CaptureOptions, ScreenCapture } from "./capture/screen";
export { listMicrophones } from "./capture/microphones";
export type { ListMicrophonesOptions, MicrophoneDevice } from "./capture/microphones";
export type {
  ActiveRecording,
  RecorderOptions,
  RecordingResult,
} from "./recording";
export { createRecorderSession } from "./session";
export type {
  RecorderSession,
  RecorderSessionOptions,
  RecorderStartOptions,
} from "./session";
export {
  AUTO_STOP_SIZE_RATIO,
  DEFAULT_AUDIO_BITRATE_BPS,
  DEFAULT_FALLBACK_VIDEO_BITRATE_BPS,
  DEFAULT_FRAME_RATE_FPS,
  DEFAULT_MAX_DURATION_MS,
  DEFAULT_MAX_VIDEO_HEIGHT,
  DEFAULT_MAX_VIDEO_WIDTH,
  DEFAULT_RECORDER_SETTINGS,
  DEFAULT_SIZE_BUDGET_BYTES,
  DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS,
  resolveRecorderSettings,
} from "./settings";
export type { RecorderSettings, RecorderSettingsOverrides } from "./settings";
