// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecordingClock } from "../src/recordingClock";

import { cleanupAfterEach } from "./helpers";

cleanupAfterEach();

describe("recording clock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("ticks elapsed time and calls onMaxDuration", () => {
    const onTick = vi.fn();
    const onMaxDuration = vi.fn();
    const clock = createRecordingClock({
      maxDurationMs: 1000,
      onTick,
      onMaxDuration,
    });

    clock.start();
    vi.advanceTimersByTime(1000);

    expect(onTick).toHaveBeenLastCalledWith(1000);
    expect(onMaxDuration).toHaveBeenCalled();
    expect(clock.getElapsedMs()).toBe(1000);
    clock.stop();
  });
});
