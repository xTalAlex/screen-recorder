// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import { createRecorderSession } from "../src/session";

import { cleanupAfterEach } from "./helpers";

const captureMocks = vi.hoisted(() => ({
  captureScreen: vi.fn(),
  isCaptureCancelled: vi.fn(),
}));
const pipelineMocks = vi.hoisted(() => ({
  startRecorder: vi.fn(),
}));

vi.mock("../src/capture", () => captureMocks);
vi.mock("../src/recording", () => pipelineMocks);

cleanupAfterEach();

const MAX_DURATION_MS = 10 * 60 * 1000;

function createFakeCapture() {
  const listeners: Record<string, Array<() => void>> = {};
  const micTrack = { enabled: true };
  const videoTrack = {
    addEventListener: vi.fn((type: string, listener: () => void) => {
      listeners[type] ??= [];
      listeners[type].push(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: () => void) => {
      listeners[type] = (listeners[type] ?? []).filter(
        (item) => item !== listener,
      );
    }),
  };
  return {
    capture: {
      videoTrack,
      micStream: { getAudioTracks: () => [micTrack] },
      release: vi.fn(),
    },
    micTrack,
    emitEnded: () => {
      (listeners.ended ?? []).forEach((listener) => listener());
    },
  };
}

function createRecordingResult(durationMs = 12_000) {
  return {
    blob: new Blob(["video-data"], { type: "video/webm" }),
    mimeType: "video/webm;codecs=vp9,opus",
    durationMs,
  };
}

describe("createRecorderSession", () => {
  let now = 0;
  let fakeCapture: ReturnType<typeof createFakeCapture>;
  let stopMock: ReturnType<typeof vi.fn>;
  let cancelMock: ReturnType<typeof vi.fn>;
  let pauseMock: ReturnType<typeof vi.fn>;
  let resumeMock: ReturnType<typeof vi.fn>;
  let onElapsed: Mock<(ms: number) => void>;
  let onStopped: Mock<(result: ReturnType<typeof createRecordingResult>) => void>;
  let onError: Mock<(error: unknown) => void>;
  let session: ReturnType<typeof createRecorderSession>;

  beforeEach(() => {
    now = 0;
    vi.useFakeTimers();
    vi.spyOn(performance, "now").mockImplementation(() => now);
    fakeCapture = createFakeCapture();
    stopMock = vi.fn().mockResolvedValue(createRecordingResult());
    cancelMock = vi.fn().mockResolvedValue(undefined);
    pauseMock = vi.fn();
    resumeMock = vi.fn();
    onElapsed = vi.fn<(ms: number) => void>();
    onStopped = vi.fn<(result: ReturnType<typeof createRecordingResult>) => void>();
    onError = vi.fn<(error: unknown) => void>();

    captureMocks.captureScreen.mockResolvedValue(fakeCapture.capture);
    captureMocks.isCaptureCancelled.mockImplementation(
      (error: unknown) =>
        (error as { name?: string } | null)?.name === "NotAllowedError",
    );
    pipelineMocks.startRecorder.mockResolvedValue({
      mode: "webcodecs",
      stop: stopMock,
      cancel: cancelMock,
      pause: pauseMock,
      resume: resumeMock,
    });
    session = createRecorderSession({
      maxDurationMs: MAX_DURATION_MS,
      onElapsed,
      onStopped,
      onError,
    });
  });

  it("starts capture with custom settings and applies microphone mute", async () => {
    const customSession = createRecorderSession({
      maxDurationMs: 500,
      sizeBudgetBytes: 1_000_000,
      frameRateFps: 24,
      onElapsed,
      onStopped,
      onError,
    });

    const started = await customSession.start({
      microphoneDeviceId: "mic-1",
      microphoneMuted: true,
    });

    expect(started).toBe(true);
    expect(captureMocks.captureScreen).toHaveBeenCalledWith({
      microphoneDeviceId: "mic-1",
      frameRateFps: 24,
    });
    expect(pipelineMocks.startRecorder).toHaveBeenCalledWith(
      fakeCapture.capture,
      expect.objectContaining({
        settings: expect.objectContaining({
          maxDurationMs: 500,
          sizeBudgetBytes: 1_000_000,
          frameRateFps: 24,
        }),
        onError: expect.any(Function),
        onSizeLimit: expect.any(Function),
      }),
    );
    expect(fakeCapture.micTrack.enabled).toBe(false);
    customSession.setMicrophoneMuted(false);
    expect(fakeCapture.micTrack.enabled).toBe(true);
    customSession.dispose();
  });

  it("emits elapsed time and auto-stops at the maximum duration", async () => {
    await session.start();
    now = 1000;
    vi.advanceTimersByTime(200);
    expect(onElapsed).toHaveBeenLastCalledWith(1000);

    stopMock.mockResolvedValue(createRecordingResult(MAX_DURATION_MS));
    now = MAX_DURATION_MS;
    vi.advanceTimersByTime(200);

    await vi.waitFor(() => expect(stopMock).toHaveBeenCalledTimes(1));
    await vi.waitFor(() =>
      expect(onStopped).toHaveBeenCalledWith(
        expect.objectContaining({ durationMs: MAX_DURATION_MS }),
      ),
    );
    expect(fakeCapture.capture.release).toHaveBeenCalledTimes(1);
  });

  it("pauses and resumes the clock and the active recording", async () => {
    await session.start();
    now = 1000;
    vi.advanceTimersByTime(200);
    expect(onElapsed).toHaveBeenLastCalledWith(1000);

    session.pause();
    expect(pauseMock).toHaveBeenCalledTimes(1);
    now = 5000;
    vi.advanceTimersByTime(1000);
    expect(onElapsed).toHaveBeenLastCalledWith(1000);

    session.resume();
    expect(resumeMock).toHaveBeenCalledTimes(1);
    now = 6000;
    vi.advanceTimersByTime(200);
    expect(onElapsed).toHaveBeenLastCalledWith(2000);
  });

  it("stops when the size limit is reached", async () => {
    await session.start();
    const options = pipelineMocks.startRecorder.mock.calls.at(-1)?.[1];
    options.onSizeLimit();

    await vi.waitFor(() => expect(stopMock).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(onStopped).toHaveBeenCalledTimes(1));
    expect(fakeCapture.capture.release).toHaveBeenCalledTimes(1);
  });

  it("stops when the shared screen track ends", async () => {
    await session.start();
    fakeCapture.emitEnded();

    await vi.waitFor(() => expect(stopMock).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(onStopped).toHaveBeenCalledTimes(1));
  });

  it("aborts and cancels when the recorder reports an error", async () => {
    await session.start();
    const options = pipelineMocks.startRecorder.mock.calls.at(-1)?.[1];
    const error = new Error("encoding failed");
    options.onError(error);

    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(error));
    expect(cancelMock).toHaveBeenCalledTimes(1);
    expect(fakeCapture.capture.release).toHaveBeenCalledTimes(1);
  });

  it("returns false when the share picker is cancelled", async () => {
    const cancelError = new Error("cancelled");
    cancelError.name = "NotAllowedError";
    captureMocks.captureScreen.mockRejectedValueOnce(cancelError);

    const started = await session.start();

    expect(started).toBe(false);
    expect(onError).not.toHaveBeenCalled();
  });

  it("rethrows capture failures that are not cancellations", async () => {
    captureMocks.captureScreen.mockRejectedValueOnce(new Error("boom"));

    await expect(session.start()).rejects.toThrow("boom");
    expect(onError).not.toHaveBeenCalled();
  });

  it("reports stop failures and releases capture", async () => {
    const stopError = new Error("stop failed");
    stopMock.mockRejectedValueOnce(stopError);
    await session.start();

    await session.stop();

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
});
