// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { captureMocks, pipelineMocks } from "../helpers/sessionMocks";
import { createDeferred } from "../helpers/stateHelpers";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session pending start", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("cancels a pending start when stop is called", async () => {
    const pending = createDeferred<unknown>();
    captureMocks.captureScreen.mockReturnValueOnce(pending.promise);
    const startPromise = harness.session.start();

    await harness.session.stop();
    pending.resolve(harness.fakeCapture.capture);

    await expect(startPromise).resolves.toBe(false);
    expect(pipelineMocks.startRecorder).not.toHaveBeenCalled();
    expect(harness.fakeCapture.capture.release).toHaveBeenCalledTimes(1);
  });

  it("disposes a pending start and rejects future starts", async () => {
    const pending = createDeferred<unknown>();
    captureMocks.captureScreen.mockReturnValueOnce(pending.promise);
    const startPromise = harness.session.start();

    harness.session.dispose();
    pending.resolve(harness.fakeCapture.capture);

    await expect(startPromise).resolves.toBe(false);
    await expect(harness.session.start()).rejects.toMatchObject({
      code: "recording-failed",
      message: "Recorder session has been disposed",
    });
    expect(harness.fakeCapture.capture.release).toHaveBeenCalledTimes(1);
  });
});
