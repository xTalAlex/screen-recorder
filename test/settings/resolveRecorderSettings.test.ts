import { describe, expect, it } from "vitest";

import {
  AUTO_STOP_SIZE_RATIO,
  DEFAULT_AUDIO_BITRATE_BPS,
  DEFAULT_AUDIO_GAIN,
  DEFAULT_MAX_DURATION_MS,
  DEFAULT_SIZE_BUDGET_BYTES,
  resolveRecorderSettings,
} from "@src/settings";

describe("recorder settings", () => {
  it("resolves default settings", () => {
    const settings = resolveRecorderSettings();

    expect(settings.maxDurationMs).toBe(DEFAULT_MAX_DURATION_MS);
    expect(settings.sizeBudgetBytes).toBe(DEFAULT_SIZE_BUDGET_BYTES);
    expect(settings.frameRateFps).toBe(15);
    expect(settings.maxVideoWidth).toBe(1280);
    expect(settings.maxVideoHeight).toBe(720);
    expect(settings.audioBitrateBps).toBe(DEFAULT_AUDIO_BITRATE_BPS);
    expect(settings.audioGain).toBe(DEFAULT_AUDIO_GAIN);
    expect(settings.audioOutputStereo).toBe(true);
  });

  it("resolves custom limits and encoding settings", () => {
    const settings = resolveRecorderSettings({
      maxDurationMs: 30_000,
      sizeBudgetBytes: 10_000,
      frameRateFps: 24,
      maxVideoWidth: 640,
      maxVideoHeight: 360,
      audioBitrateBps: 64_000,
      audioGain: 1,
      audioOutputStereo: false,
      fallbackVideoBitrateBps: 400_000,
      videoKeyframeIntervalSeconds: 2,
    });

    expect(settings).toEqual({
      maxDurationMs: 30_000,
      sizeBudgetBytes: 10_000,
      frameRateFps: 24,
      maxVideoWidth: 640,
      maxVideoHeight: 360,
      audioBitrateBps: 64_000,
      audioGain: 1,
      audioOutputStereo: false,
      fallbackVideoBitrateBps: 400_000,
      videoKeyframeIntervalSeconds: 2,
    });
  });

  it("uses defaults for explicitly undefined overrides", () => {
    const settings = resolveRecorderSettings({
      maxDurationMs: undefined,
      frameRateFps: undefined,
    });

    expect(settings.maxDurationMs).toBe(DEFAULT_MAX_DURATION_MS);
    expect(settings.frameRateFps).toBe(15);
  });

  it("uses 90% of the budget as auto-stop threshold", () => {
    expect(AUTO_STOP_SIZE_RATIO).toBe(0.9);
  });
});
