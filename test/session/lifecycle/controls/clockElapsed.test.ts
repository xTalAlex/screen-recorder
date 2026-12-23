// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { createRecordingResult } from "../helpers/fakes";

vi.mock("../../../../src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("../../../../src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

const MAX_DURATION_MS = 10 * 60 * 1000;

describe("recorder session clock", () => {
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

  it("emits elapsed time and auto-stops at the maximum duration", async () => {
    await harness.session.start();
    now = 1000;
    vi.advanceTimersByTime(200);
    expect(harness.onElapsed).toHaveBeenLastCalledWith(1000);

    harness.stopMock.mockResolvedValue(createRecordingResult(MAX_DURATION_MS));
    now = MAX_DURATION_MS;
    vi.advanceTimersByTime(200);

    await vi.waitFor(() => expect(harness.stopMock).toHaveBeenCalledTimes(1));
    await vi.waitFor(() =>
      expect(harness.onStopped).toHaveBeenCalledWith(
        expect.objectContaining({ durationMs: MAX_DURATION_MS }),
      ),
    );
    expect(harness.fakeCapture.capture.release).toHaveBeenCalledTimes(1);
  });
});
