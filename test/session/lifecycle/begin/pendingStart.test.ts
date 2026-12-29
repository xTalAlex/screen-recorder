// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { captureMocks, pipelineMocks } from "../helpers/sessionMocks";
import { createDeferred } from "../helpers/deferred";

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

  it("releases capture immediately when stop arrives during recorder startup", async () => {
    const pendingRecorder = createDeferred<unknown>();
    const cancelMock = vi.fn().mockResolvedValue(undefined);
    pipelineMocks.startRecorder.mockReturnValueOnce(pendingRecorder.promise);
    const startPromise = harness.session.start();
    await vi.waitFor(() => expect(pipelineMocks.startRecorder).toHaveBeenCalledTimes(1));

    await harness.session.stop();

    expect(harness.fakeCapture.capture.release).toHaveBeenCalledTimes(1);
    expect(harness.session.getStatus()).toBe("idle");

    pendingRecorder.resolve({
      cancel: cancelMock,
      stop: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
    });
    await expect(startPromise).resolves.toBe(false);
    expect(cancelMock).toHaveBeenCalledTimes(1);
  });

  it("releases capture immediately when recorder startup fails", async () => {
    const pendingRecorder = createDeferred<unknown>();
    let reportError: ((error: Error) => void) | undefined;
    pipelineMocks.startRecorder.mockImplementationOnce(
      (_capture: unknown, options: { onError?: (error: Error) => void }) => {
        reportError = options.onError;
        return pendingRecorder.promise;
      },
    );
    const startPromise = harness.session.start();
    await vi.waitFor(() => expect(pipelineMocks.startRecorder).toHaveBeenCalledTimes(1));

    reportError?.(new Error("encoder failed"));
    await vi.waitFor(() => expect(harness.onError).toHaveBeenCalledTimes(1));

    expect(harness.fakeCapture.capture.release).toHaveBeenCalledTimes(1);
    expect(harness.session.getStatus()).toBe("idle");

    pendingRecorder.resolve({
      cancel: vi.fn().mockResolvedValue(undefined),
      stop: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
    });
    await expect(startPromise).resolves.toBe(false);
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
