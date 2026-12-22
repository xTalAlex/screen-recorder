import { describe, expect, it, vi } from "vitest";

import {
  createSizeLimitNotifier,
  getAutoStopSizeBytes,
} from "../../../src/recording/core/sizeLimit";
import { resolveRecorderSettings } from "../../../src/settings";

describe("recording size limit", () => {
  it("computes the auto-stop threshold from the size budget", () => {
    const settings = resolveRecorderSettings({ sizeBudgetBytes: 1_000 });
    expect(getAutoStopSizeBytes(settings)).toBe(900);
  });

  it("notifies the size limit only once", () => {
    const onLimit = vi.fn();
    const notify = createSizeLimitNotifier(100, onLimit);

    notify(50);
    notify(100);
    notify(200);

    expect(onLimit).toHaveBeenCalledTimes(1);
  });

  it("tolerates a missing limit callback", () => {
    expect(() => createSizeLimitNotifier(100)(100)).not.toThrow();
  });
});
