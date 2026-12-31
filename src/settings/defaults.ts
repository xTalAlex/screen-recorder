import type { RecorderSettings } from "@src/settings/types";

/** Default maximum recording duration: 10 minutes. */
export const DEFAULT_MAX_DURATION_MS = 10 * 60 * 1000;

/** Default nominal size budget for a 10-minute recording. */
export const DEFAULT_SIZE_BUDGET_BYTES = 50 * 1024 * 1024;

/** Ratio of the size budget that triggers the automatic stop. */
export const AUTO_STOP_SIZE_RATIO = 0.9;

/** Default capture frame rate. */
export const DEFAULT_FRAME_RATE_FPS = 15;

/** Default maximum captured video width in pixels. */
export const DEFAULT_MAX_VIDEO_WIDTH = 1280;

/** Default maximum captured video height in pixels. */
export const DEFAULT_MAX_VIDEO_HEIGHT = 720;

/** Default audio bitrate for Opus/AAC encoding: 128 kbps. */
export const DEFAULT_AUDIO_BITRATE_BPS = 128_000;

/** Default master audio gain applied before the limiter and encoder. */
export const DEFAULT_AUDIO_GAIN = 0.7;

/** Default to stereo output; set false to downmix to mono in Web Audio. */
export const DEFAULT_AUDIO_OUTPUT_STEREO = true;

/** Default video bitrate for the MediaRecorder fallback. */
export const DEFAULT_FALLBACK_VIDEO_BITRATE_BPS = 600_000;

/** Default interval between forced keyframes in seconds. */
export const DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS = 5;

/** Default settings preserving the original recording pipeline behavior. */
export const DEFAULT_RECORDER_SETTINGS: Readonly<RecorderSettings> = Object.freeze({
  maxDurationMs: DEFAULT_MAX_DURATION_MS,
  sizeBudgetBytes: DEFAULT_SIZE_BUDGET_BYTES,
  frameRateFps: DEFAULT_FRAME_RATE_FPS,
  maxVideoWidth: DEFAULT_MAX_VIDEO_WIDTH,
  maxVideoHeight: DEFAULT_MAX_VIDEO_HEIGHT,
  audioBitrateBps: DEFAULT_AUDIO_BITRATE_BPS,
  audioGain: DEFAULT_AUDIO_GAIN,
  audioOutputStereo: DEFAULT_AUDIO_OUTPUT_STEREO,
  fallbackVideoBitrateBps: DEFAULT_FALLBACK_VIDEO_BITRATE_BPS,
  videoKeyframeIntervalSeconds: DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS,
});
