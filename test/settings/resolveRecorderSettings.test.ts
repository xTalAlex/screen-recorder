import { describe, expect, it } from "vitest";

import {
  AUTO_STOP_SIZE_RATIO,
  DEFAULT_MAX_DURATION_MS,
  DEFAULT_SIZE_BUDGET_BYTES,
  resolveRecorderSettings,
} from "../../src/settings";

describe("recorder settings", () => {
  it("resolves default settings", () => {
    const settings = resolveRecorderSettings();

    expect(settings.maxDurationMs).toBe(DEFAULT_MAX_DURATION_MS);
    expect(settings.sizeBudgetBytes).toBe(DEFAULT_SIZE_BUDGET_BYTES);
    expect(settings.frameRateFps).toBe(15);
    expect(settings.maxVideoWidth).toBe(1280);
    expect(settings.maxVideoHeight).toBe(720);
  });

  it("resolves custom limits and encoding settings", () => {
    const settings = resolveRecorderSettings({
      maxDurationMs: 30_000,
      sizeBudgetBytes: 10_000,
      frameRateFps: 24,
      maxVideoWidth: 640,
      maxVideoHeight: 360,
      audioBitrateBps: 64_000,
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
      fallbackVideoBitrateBps: 400_000,
      videoKeyframeIntervalSeconds: 2,
    });
  });

  it("uses 90% of the budget as auto-stop threshold", () => {
    expect(AUTO_STOP_SIZE_RATIO).toBe(0.9);
  });

  it.each([
    ["maxDurationMs", { maxDurationMs: 0 }],
    ["sizeBudgetBytes", { sizeBudgetBytes: -1 }],
    ["frameRateFps", { frameRateFps: Number.NaN }],
    ["maxVideoWidth", { maxVideoWidth: 1 }],
    ["maxVideoHeight", { maxVideoHeight: 0 }],
    ["audioBitrateBps", { audioBitrateBps: -10 }],
    ["fallbackVideoBitrateBps", { fallbackVideoBitrateBps: Infinity }],
    ["videoKeyframeIntervalSeconds", { videoKeyframeIntervalSeconds: 0 }],
  ])("rejects invalid %s", (name, overrides) => {
    expect(() => resolveRecorderSettings(overrides)).toThrow(
      new RegExp(`${name} must be a finite number`),
    );
  });
});
