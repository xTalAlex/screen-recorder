import { DEFAULT_RECORDER_SETTINGS } from "@src/settings/defaults";
import type { RecorderSettings, RecorderSettingsOverrides } from "@src/settings/types";

function assertMinimum(name: string, value: number, minimum: number): void {
  if (!Number.isFinite(value) || value < minimum) {
    throw new RangeError(`${name} must be a finite number >= ${minimum}`);
  }
}

/** Merges overrides with defaults and validates every numeric setting. */
export function resolveRecorderSettings(
  overrides: RecorderSettingsOverrides = {},
): RecorderSettings {
  const settings: RecorderSettings = {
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

  assertMinimum("maxDurationMs", settings.maxDurationMs, 1);
  assertMinimum("sizeBudgetBytes", settings.sizeBudgetBytes, 1);
  assertMinimum("frameRateFps", settings.frameRateFps, 1);
  assertMinimum("maxVideoWidth", settings.maxVideoWidth, 2);
  assertMinimum("maxVideoHeight", settings.maxVideoHeight, 2);
  assertMinimum("audioBitrateBps", settings.audioBitrateBps, 1);
  assertMinimum(
    "fallbackVideoBitrateBps",
    settings.fallbackVideoBitrateBps,
    1,
  );
  assertMinimum(
    "videoKeyframeIntervalSeconds",
    settings.videoKeyframeIntervalSeconds,
    1,
  );

  return settings;
}
