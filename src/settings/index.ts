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
} from "@src/settings/defaults";
export { resolveRecorderSettings } from "@src/settings/resolveRecorderSettings";
export type { RecorderSettings, RecorderSettingsOverrides } from "@src/settings/types";
