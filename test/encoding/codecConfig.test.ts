import { describe, expect, it } from "vitest";

import { getAudioEncoding, getVideoBitrateBps } from "@src/encoding";
import { DEFAULT_RECORDER_SETTINGS, resolveRecorderSettings } from "@src/settings";

describe("audio encoding format", () => {
  it("derives channel count from audioOutputStereo at 48 kHz", () => {
    expect(getAudioEncoding(DEFAULT_RECORDER_SETTINGS)).toEqual({
      numberOfChannels: 2,
      sampleRate: 48_000,
    });
    expect(getAudioEncoding(resolveRecorderSettings({ audioOutputStereo: false }))).toEqual({
      numberOfChannels: 1,
      sampleRate: 48_000,
    });
  });
});

describe("video bitrate budget", () => {
  it("derives the video bitrate from the size budget and duration", () => {
    const settings = resolveRecorderSettings({
      sizeBudgetBytes: 10 * 1024 * 1024,
      maxDurationMs: 60_000,
      audioBitrateBps: 48_000,
    });

    expect(getVideoBitrateBps(settings)).toBe(1_210_291);
  });

  it("clamps extreme budgets to a safe bitrate range", () => {
    expect(
      getVideoBitrateBps({ ...DEFAULT_RECORDER_SETTINGS, sizeBudgetBytes: 1, maxDurationMs: 1 }),
    ).toBe(100_000);
  });
});
