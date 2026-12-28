// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "./helpers/sessionHarness";

vi.mock("@src/capture/screen", async () => (await import("./helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("./helpers/sessionMocks")).pipelineMocks);

describe("recorder session callback safety", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    harness = installSessionHarness();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.resetAllMocks();
  });

  it("reports the result even when onStopped throws", async () => {
    harness.onStopped.mockImplementation(() => {
      throw new Error("onStopped failed");
    });
    await harness.session.start();

    await harness.session.stop();

    expect(harness.onError).not.toHaveBeenCalled();
    expect(harness.fakeCapture.capture.release).toHaveBeenCalled();
    expect(harness.session.getStatus()).toBe("idle");
  });

  it("starts even when onStateChange and onElapsed throw", async () => {
    harness.onStateChange.mockImplementation(() => {
      throw new Error("onStateChange failed");
    });
    harness.onElapsed.mockImplementation(() => {
      throw new Error("onElapsed failed");
    });

    await expect(harness.session.start()).resolves.toBe(true);
    expect(harness.session.getStatus()).toBe("recording");
  });

  it("suppresses callbacks after dispose during ending", async () => {
    let finishStop!: (
      value: ReturnType<typeof import("./helpers/recordingResultFixture").createRecordingResult>,
    ) => void;
    harness.stopMock.mockReturnValue(
      new Promise((resolve) => {
        finishStop = resolve;
      }),
    );
    await harness.session.start();
    const stopping = harness.session.stop();

    harness.session.dispose();
    finishStop((await import("./helpers/recordingResultFixture")).createRecordingResult());
    await stopping;

    expect(harness.onStopped).not.toHaveBeenCalled();
    expect(harness.onError).not.toHaveBeenCalled();
    expect(harness.session.getStatus()).toBe("disposed");
  });
});
