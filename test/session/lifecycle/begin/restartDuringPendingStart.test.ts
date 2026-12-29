// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { createFakeCapture } from "../helpers/fakeCapture";
import { createDeferred } from "../helpers/deferred";
import { captureMocks, pipelineMocks } from "../helpers/sessionMocks";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session restart during pending start", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("releases a stale capture without touching the new session", async () => {
    const pending = createDeferred<unknown>();
    const oldCapture = createFakeCapture();
    captureMocks.captureScreen.mockReturnValueOnce(pending.promise);
    const first = harness.session.start();
    await harness.session.stop();
    await expect(harness.session.start()).resolves.toBe(true);

    pending.resolve(oldCapture.capture);
    await expect(first).resolves.toBe(false);

    expect(oldCapture.capture.release).toHaveBeenCalledTimes(1);
    expect(harness.fakeCapture.capture.release).not.toHaveBeenCalled();
    expect(harness.cancelMock).not.toHaveBeenCalled();
    expect(harness.session.getStatus()).toBe("recording");
  });

  it("ignores a stale capture rejection after a new start", async () => {
    const pending = createDeferred<unknown>();
    const oldError = new Error("old capture failed");
    oldError.name = "NotSupportedError";
    captureMocks.captureScreen.mockReturnValueOnce(pending.promise);
    const first = harness.session.start();
    await harness.session.stop();
    await expect(harness.session.start()).resolves.toBe(true);

    pending.reject(oldError);
    await expect(first).resolves.toBe(false);

    expect(harness.onError).not.toHaveBeenCalled();
    expect(harness.fakeCapture.capture.release).not.toHaveBeenCalled();
    expect(harness.session.getStatus()).toBe("recording");
  });

  it("cancels a stale recorder and keeps the new recording", async () => {
    const pendingRecorder = createDeferred<unknown>();
    const oldCapture = createFakeCapture();
    const oldCancel = vi.fn().mockResolvedValue(undefined);
    const oldRecording = { cancel: oldCancel, stop: vi.fn(), pause: vi.fn(), resume: vi.fn() };
    captureMocks.captureScreen.mockResolvedValueOnce(oldCapture.capture);
    pipelineMocks.startRecorder.mockReturnValueOnce(pendingRecorder.promise);
    const first = harness.session.start();
    await vi.waitFor(() => expect(pipelineMocks.startRecorder).toHaveBeenCalledTimes(1));
    await harness.session.stop();
    await expect(harness.session.start()).resolves.toBe(true);

    pendingRecorder.resolve(oldRecording);
    await expect(first).resolves.toBe(false);

    expect(oldCancel).toHaveBeenCalledTimes(1);
    expect(oldCapture.capture.release).toHaveBeenCalledTimes(1);
    expect(harness.cancelMock).not.toHaveBeenCalled();
    expect(harness.fakeCapture.capture.release).not.toHaveBeenCalled();
    expect(harness.session.getStatus()).toBe("recording");
  });

  it("swallows a stale recorder rejection without reporting an error", async () => {
    const pendingRecorder = createDeferred<unknown>();
    const oldCapture = createFakeCapture();
    captureMocks.captureScreen.mockResolvedValueOnce(oldCapture.capture);
    pipelineMocks.startRecorder.mockReturnValueOnce(pendingRecorder.promise);
    const first = harness.session.start();
    await vi.waitFor(() => expect(pipelineMocks.startRecorder).toHaveBeenCalledTimes(1));
    await harness.session.stop();
    await expect(harness.session.start()).resolves.toBe(true);

    pendingRecorder.reject(new Error("stale recorder failed"));
    await expect(first).resolves.toBe(false);

    expect(harness.onError).not.toHaveBeenCalled();
    expect(oldCapture.capture.release).toHaveBeenCalledTimes(1);
    expect(harness.fakeCapture.capture.release).not.toHaveBeenCalled();
    expect(harness.session.getStatus()).toBe("recording");
  });
});
