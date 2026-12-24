// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { pipelineMocks } from "../helpers/sessionMocks";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session stop", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    vi.useFakeTimers();
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.resetAllMocks();
  });

  it("reports stop failures and releases capture", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const stopError = new Error("stop failed");
    harness.stopMock.mockRejectedValueOnce(stopError);
    await harness.session.start();

    await harness.session.stop();

    expect(consoleError).not.toHaveBeenCalled();
    expect(harness.onError).toHaveBeenCalledWith({
      code: "recording-failed",
      message: "stop failed",
      cause: stopError,
    });
    expect(harness.fakeCapture.capture.release).toHaveBeenCalledTimes(1);
    expect(harness.onStopped).not.toHaveBeenCalled();
  });

  it("allows restarting after a completed stop", async () => {
    await harness.session.start();
    await harness.session.stop();
    await expect(harness.session.start()).resolves.toBe(true);
    expect(pipelineMocks.startRecorder).toHaveBeenCalledTimes(2);
  });
});
