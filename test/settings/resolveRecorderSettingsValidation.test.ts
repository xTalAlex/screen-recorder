import { describe, expect, it } from "vitest";

import { resolveRecorderSettings } from "@src/settings";

describe("recorder settings validation", () => {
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
      new RegExp(`${name} must be an integer between`),
    );
  });

  it.each([0.05, 2.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects invalid audioGain %s",
    (audioGain) => {
      expect(() => resolveRecorderSettings({ audioGain })).toThrow(
        "audioGain must be a number between 0.1 and 2",
      );
    },
  );

  it("defaults to 128 kbps, 0.7 gain and stereo output", () => {
    const settings = resolveRecorderSettings();
    expect(settings.audioBitrateBps).toBe(128_000);
    expect(settings.audioGain).toBe(0.7);
    expect(settings.audioOutputStereo).toBe(true);
  });

  it("rejects non-boolean audioOutputStereo values", () => {
    expect(() =>
      resolveRecorderSettings({ audioOutputStereo: "yes" as unknown as boolean }),
    ).toThrow("audioOutputStereo must be a boolean");
  });
});
