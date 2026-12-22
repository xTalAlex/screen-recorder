// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import { createRecorderSession } from "../src/session";

import { cleanupAfterEach } from "./helpers";

const captureMocks = vi.hoisted(() => ({
  captureScreen: vi.fn(),
}));
const pipelineMocks = vi.hoisted(() => ({
  startRecorder: vi.fn(),
}));

vi.mock("../src/capture", () => captureMocks);
vi.mock("../src/pipeline", () => pipelineMocks);

cleanupAfterEach();

const MAX_DURATION_MS = 10 * 60 * 1000;

function createFakeCapture() {
  return {
    capture: {
      videoTrack: {},
      release: vi.fn(),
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
  let fakeCapture: ReturnType<typeof createFakeCapture>;
  let stopMock: ReturnType<typeof vi.fn>;
  let cancelMock: ReturnType<typeof vi.fn>;
  let onStopped: Mock<(result: ReturnType<typeof createRecordingResult>) => void>;
  let onError: Mock<(error: unknown) => void>;
  let session: ReturnType<typeof createRecorderSession>;

  beforeEach(() => {
    fakeCapture = createFakeCapture();
    stopMock = vi.fn().mockResolvedValue(createRecordingResult());
    cancelMock = vi.fn().mockResolvedValue(undefined);
    onStopped = vi.fn<(result: ReturnType<typeof createRecordingResult>) => void>();
    onError = vi.fn<(error: unknown) => void>();

    captureMocks.captureScreen.mockResolvedValue(fakeCapture.capture);
    pipelineMocks.startRecorder.mockResolvedValue({
      mode: "webcodecs",
      stop: stopMock,
      cancel: cancelMock,
    });
    session = createRecorderSession({
      maxDurationMs: MAX_DURATION_MS,
      onStopped,
      onError,
    });
  });

  it("starts capture with custom settings", async () => {
    const customSession = createRecorderSession({
      maxDurationMs: 500,
      sizeBudgetBytes: 1_000_000,
      frameRateFps: 24,
      onStopped,
      onError,
    });

    const started = await customSession.start({ microphoneDeviceId: "mic-1" });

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
      }),
    );
    customSession.dispose();
  });

  it("stops recording and emits the result", async () => {
    await session.start();

    await session.stop();

    expect(stopMock).toHaveBeenCalledTimes(1);
    expect(onStopped).toHaveBeenCalledWith(
      expect.objectContaining({ durationMs: 12_000 }),
    );
    expect(fakeCapture.capture.release).toHaveBeenCalledTimes(1);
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
