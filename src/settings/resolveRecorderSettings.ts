import { DEFAULT_RECORDER_SETTINGS } from "@src/settings/defaults";
import type { RecorderSettings, RecorderSettingsOverrides } from "@src/settings/types";

interface SettingRange {
  min: number;
  max: number;
  integer?: boolean;
}

type NumericSetting = Exclude<keyof RecorderSettings, "audioOutputStereo">;

const SETTING_RANGES: Record<NumericSetting, SettingRange> = {
  maxDurationMs: { min: 1, max: 86_400_000 },
  sizeBudgetBytes: { min: 1, max: Number.MAX_SAFE_INTEGER },
  frameRateFps: { min: 1, max: 240 },
  maxVideoWidth: { min: 2, max: 7680 },
  maxVideoHeight: { min: 2, max: 7680 },
  audioBitrateBps: { min: 1, max: 1_000_000 },
  audioGain: { min: 0.1, max: 2, integer: false },
  fallbackVideoBitrateBps: { min: 1, max: 100_000_000 },
  videoKeyframeIntervalSeconds: { min: 1, max: 3600 },
};

function isValidSetting(value: number, range: SettingRange): boolean {
  const integer = range.integer !== false;
  const numeric = Number.isFinite(value) && (!integer || Number.isInteger(value));
  return numeric && value >= range.min && value <= range.max;
}

function assertSetting(name: NumericSetting, value: number): void {
  const range = SETTING_RANGES[name];
  if (!isValidSetting(value, range)) {
    const kind = range.integer === false ? "a number" : "an integer";
    throw new RangeError(`${name} must be ${kind} between ${range.min} and ${range.max}`);
  }
}

function resolveStereo(overrides: RecorderSettingsOverrides): boolean {
  const value = overrides.audioOutputStereo;
  if (value !== undefined && typeof value !== "boolean") {
    throw new TypeError("audioOutputStereo must be a boolean");
  }
  return value ?? DEFAULT_RECORDER_SETTINGS.audioOutputStereo;
}

/** Merges overrides with defaults and validates every setting. */
export function resolveRecorderSettings(
  overrides: RecorderSettingsOverrides = {},
): RecorderSettings {
  const settings: RecorderSettings = { ...DEFAULT_RECORDER_SETTINGS };
  (Object.keys(SETTING_RANGES) as NumericSetting[]).forEach((name) => {
    const value = overrides[name];
    if (value !== undefined) settings[name] = value;
  });
  (Object.keys(SETTING_RANGES) as NumericSetting[]).forEach((name) => {
    assertSetting(name, settings[name]);
  });
  settings.audioOutputStereo = resolveStereo(overrides);
  return settings;
}
