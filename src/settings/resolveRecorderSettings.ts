import { DEFAULT_RECORDER_SETTINGS } from "./defaults";
import type { RecorderSettings, RecorderSettingsOverrides } from "./types";

/** Merges overrides with the default recorder settings. */
export function resolveRecorderSettings(
  overrides: RecorderSettingsOverrides = {},
): RecorderSettings {
  return {
    maxDurationMs:
      overrides.maxDurationMs ?? DEFAULT_RECORDER_SETTINGS.maxDurationMs,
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
