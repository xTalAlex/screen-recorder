// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

const MAX_DURATION_MS = 10 * 60 * 1000;

describe("recorder session pause and resume", () => {
  let now = 0;
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    now = 0;
    vi.useFakeTimers();
    vi.spyOn(performance, "now").mockImplementation(() => now);
    harness = installSessionHarness({ maxDurationMs: MAX_DURATION_MS });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.resetAllMocks();
  });

  it("pauses and resumes the clock and the active recording", async () => {
    await harness.session.start();
    now = 1000;
    vi.advanceTimersByTime(200);
    expect(harness.onElapsed).toHaveBeenLastCalledWith(1000);

    harness.session.pause();
    expect(harness.pauseMock).toHaveBeenCalledTimes(1);
    now = 5000;
    vi.advanceTimersByTime(1000);
    expect(harness.onElapsed).toHaveBeenLastCalledWith(1000);

    harness.session.resume();
    expect(harness.resumeMock).toHaveBeenCalledTimes(1);
    now = 6000;
    vi.advanceTimersByTime(200);
    expect(harness.onElapsed).toHaveBeenLastCalledWith(2000);
  });

  it("keeps the session clock running when recorder pause throws", async () => {
    await harness.session.start();
    harness.pauseMock.mockImplementation(() => {
      throw new Error("pause failed");
    });
    now = 1000;
    vi.advanceTimersByTime(200);
    expect(harness.onElapsed).toHaveBeenLastCalledWith(1000);

    expect(() => harness.session.pause()).toThrow("pause failed");
    now = 2000;
    vi.advanceTimersByTime(200);

    expect(harness.session.getStatus()).toBe("recording");
    expect(harness.onElapsed).toHaveBeenLastCalledWith(2000);
  });
});
