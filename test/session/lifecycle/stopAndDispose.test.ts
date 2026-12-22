// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderSession } from "../../../src/session";

import {
  createFakeCapture,
  createRecordingResult,
  type ErrorMock,
  type StoppedMock,
} from "./fakes";

const captureMocks = vi.hoisted(() => ({
  captureScreen: vi.fn(),
  isCaptureCancelled: vi.fn(),
}));
const pipelineMocks = vi.hoisted(() => ({ startRecorder: vi.fn() }));

vi.mock("../../../src/capture", () => captureMocks);
vi.mock("../../../src/recording", () => pipelineMocks);

describe("recorder session stop and dispose", () => {
  let fakeCapture: ReturnType<typeof createFakeCapture>;
  let stopMock: ReturnType<typeof vi.fn>;
  let cancelMock: ReturnType<typeof vi.fn>;
  let onStopped: StoppedMock;
  let onError: ErrorMock;
  let session: ReturnType<typeof createRecorderSession>;

  beforeEach(() => {
    vi.useFakeTimers();
    fakeCapture = createFakeCapture();
    stopMock = vi.fn().mockResolvedValue(createRecordingResult());
    cancelMock = vi.fn().mockResolvedValue(undefined);
    onStopped = vi.fn();
    onError = vi.fn();
    captureMocks.captureScreen.mockResolvedValue(fakeCapture.capture);
    captureMocks.isCaptureCancelled.mockReturnValue(false);
    pipelineMocks.startRecorder.mockResolvedValue({
      mode: "webcodecs",
      stop: stopMock,
      cancel: cancelMock,
      pause: vi.fn(),
      resume: vi.fn(),
    });
    session = createRecorderSession({
      onElapsed: vi.fn(),
      onStopped,
      onError,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.resetAllMocks();
  });

  it("reports stop failures and releases capture", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const stopError = new Error("stop failed");
    stopMock.mockRejectedValueOnce(stopError);
    await session.start();

    await session.stop();

    expect(consoleError).toHaveBeenCalledWith("Recording stop failed", stopError);
    expect(onError).toHaveBeenCalledWith(stopError);
    expect(fakeCapture.capture.release).toHaveBeenCalledTimes(1);
    expect(onStopped).not.toHaveBeenCalled();
  });

  it("disposes active recordings and releases capture", async () => {
    await session.start();

    session.dispose();

    expect(cancelMock).toHaveBeenCalledTimes(1);
    expect(fakeCapture.capture.release).toHaveBeenCalledTimes(1);
    expect(onStopped).not.toHaveBeenCalled();
  });

  it("allows restarting after a completed stop", async () => {
    await session.start();
    await session.stop();
    await expect(session.start()).resolves.toBe(true);
    expect(pipelineMocks.startRecorder).toHaveBeenCalledTimes(2);
  });
});
