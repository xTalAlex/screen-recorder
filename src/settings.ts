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

/** Default audio bitrate for Opus/AAC encoding: 48 kbps mono. */
export const DEFAULT_AUDIO_BITRATE_BPS = 48_000;

/** Default video bitrate for the MediaRecorder fallback. */
export const DEFAULT_FALLBACK_VIDEO_BITRATE_BPS = 600_000;

/** Default interval between forced keyframes in seconds. */
export const DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS = 5;

/** Resolved settings used by the capture and encoding pipeline. */
export interface RecorderSettings {
  maxDurationMs: number;
  sizeBudgetBytes: number;
  frameRateFps: number;
  maxVideoWidth: number;
  maxVideoHeight: number;
  audioBitrateBps: number;
  fallbackVideoBitrateBps: number;
  videoKeyframeIntervalSeconds: number;
}

/** Optional overrides accepted when configuring a recorder session. */
export type RecorderSettingsOverrides = Partial<RecorderSettings>;

/** Default settings preserving the original recording pipeline behavior. */
export const DEFAULT_RECORDER_SETTINGS: Readonly<RecorderSettings> = {
  maxDurationMs: DEFAULT_MAX_DURATION_MS,
  sizeBudgetBytes: DEFAULT_SIZE_BUDGET_BYTES,
  frameRateFps: DEFAULT_FRAME_RATE_FPS,
  maxVideoWidth: DEFAULT_MAX_VIDEO_WIDTH,
  maxVideoHeight: DEFAULT_MAX_VIDEO_HEIGHT,
  audioBitrateBps: DEFAULT_AUDIO_BITRATE_BPS,
  fallbackVideoBitrateBps: DEFAULT_FALLBACK_VIDEO_BITRATE_BPS,
  videoKeyframeIntervalSeconds: DEFAULT_VIDEO_KEYFRAME_INTERVAL_SECONDS,
};

/** Merges overrides with the default recorder settings. */
export function resolveRecorderSettings(
  overrides: RecorderSettingsOverrides = {},
): RecorderSettings {
  return {
    maxDurationMs: overrides.maxDurationMs ?? DEFAULT_RECORDER_SETTINGS.maxDurationMs,
    sizeBudgetBytes:
      overrides.sizeBudgetBytes ?? DEFAULT_RECORDER_SETTINGS.sizeBudgetBytes,
    frameRateFps:
      overrides.frameRateFps ?? DEFAULT_RECORDER_SETTINGS.frameRateFps,
    maxVideoWidth:
      overrides.maxVideoWidth ?? DEFAULT_RECORDER_SETTINGS.maxVideoWidth,
    maxVideoHeight:
      overrides.maxVideoHeight ?? DEFAULT_RECORDER_SETTINGS.maxVideoHeight,
    audioBitrateBps:
      overrides.audioBitrateBps ?? DEFAULT_RECORDER_SETTINGS.audioBitrateBps,
    fallbackVideoBitrateBps:
      overrides.fallbackVideoBitrateBps ??
      DEFAULT_RECORDER_SETTINGS.fallbackVideoBitrateBps,
    videoKeyframeIntervalSeconds:
      overrides.videoKeyframeIntervalSeconds ??
      DEFAULT_RECORDER_SETTINGS.videoKeyframeIntervalSeconds,
  };
}
