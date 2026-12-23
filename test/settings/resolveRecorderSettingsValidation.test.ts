import { describe, expect, it } from "vitest";

import { resolveRecorderSettings } from "../../src/settings";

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
      new RegExp(`${name} must be a finite number`),
    );
  });
});
