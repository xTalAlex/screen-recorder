import { DEFAULT_RECORDER_SETTINGS } from "@src/settings/defaults";
import type { RecorderSettings, RecorderSettingsOverrides } from "@src/settings/types";

interface SettingRange {
  min: number;
  max: number;
}

const SETTING_RANGES: Record<keyof RecorderSettings, SettingRange> = {
  maxDurationMs: { min: 1, max: 86_400_000 },
  sizeBudgetBytes: { min: 1, max: Number.MAX_SAFE_INTEGER },
  frameRateFps: { min: 1, max: 240 },
  maxVideoWidth: { min: 2, max: 7680 },
  maxVideoHeight: { min: 2, max: 7680 },
  audioBitrateBps: { min: 1, max: 1_000_000 },
  fallbackVideoBitrateBps: { min: 1, max: 100_000_000 },
  videoKeyframeIntervalSeconds: { min: 1, max: 3600 },
};

function assertSetting(name: keyof RecorderSettings, value: number): void {
  const { min, max } = SETTING_RANGES[name];
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer between ${min} and ${max}`);
  }
}

/** Merges overrides with defaults and validates every numeric setting. */
export function resolveRecorderSettings(
  overrides: RecorderSettingsOverrides = {},
): RecorderSettings {
  const settings: RecorderSettings = { ...DEFAULT_RECORDER_SETTINGS };
  (Object.keys(SETTING_RANGES) as Array<keyof RecorderSettings>).forEach((name) => {
    const value = overrides[name];
    if (value !== undefined) settings[name] = value;
  });
  (Object.keys(SETTING_RANGES) as Array<keyof RecorderSettings>).forEach((name) => {
    assertSetting(name, settings[name]);
  });
  return settings;
}
