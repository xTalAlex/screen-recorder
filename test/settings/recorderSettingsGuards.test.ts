import { describe, expect, it } from "vitest";

import { DEFAULT_RECORDER_SETTINGS, resolveRecorderSettings } from "@src/settings";

describe("recorder settings guards", () => {
  it("rejects fractional and out-of-range values", () => {
    expect(() => resolveRecorderSettings({ frameRateFps: 15.5 })).toThrow(
      "frameRateFps must be an integer",
    );
    expect(() => resolveRecorderSettings({ maxVideoWidth: 8000 })).toThrow(
      "maxVideoWidth must be an integer between",
    );
  });

  it("freezes the exported defaults", () => {
    expect(Object.isFrozen(DEFAULT_RECORDER_SETTINGS)).toBe(true);
  });
});
