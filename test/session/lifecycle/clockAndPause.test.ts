// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderSession } from "../../../src/session";

import { createFakeCapture, createRecordingResult, type ElapsedMock, type StoppedMock } from "./fakes";

const captureMocks = vi.hoisted(() => ({
  captureScreen: vi.fn(),
  isCaptureCancelled: vi.fn(),
}));
const pipelineMocks = vi.hoisted(() => ({ startRecorder: vi.fn() }));

vi.mock("../../../src/capture", () => captureMocks);
vi.mock("../../../src/recording", () => pipelineMocks);

const MAX_DURATION_MS = 10 * 60 * 1000;

describe("recorder session clock and pause", () => {
  let now = 0;
  let fakeCapture: ReturnType<typeof createFakeCapture>;
  let stopMock: ReturnType<typeof vi.fn>;
  let pauseMock: ReturnType<typeof vi.fn>;
  let resumeMock: ReturnType<typeof vi.fn>;
  let onElapsed: ElapsedMock;
  let onStopped: StoppedMock;
  let session: ReturnType<typeof createRecorderSession>;

  beforeEach(() => {
    now = 0;
    vi.useFakeTimers();
    vi.spyOn(performance, "now").mockImplementation(() => now);
    fakeCapture = createFakeCapture();
    stopMock = vi.fn().mockResolvedValue(createRecordingResult());
    pauseMock = vi.fn();
    resumeMock = vi.fn();
    onElapsed = vi.fn();
    onStopped = vi.fn();
    captureMocks.captureScreen.mockResolvedValue(fakeCapture.capture);
    captureMocks.isCaptureCancelled.mockReturnValue(false);
    pipelineMocks.startRecorder.mockResolvedValue({
      mode: "webcodecs",
      stop: stopMock,
      cancel: vi.fn().mockResolvedValue(undefined),
      pause: pauseMock,
      resume: resumeMock,
    });
    session = createRecorderSession({
      maxDurationMs: MAX_DURATION_MS,
      onElapsed,
      onStopped,
      onError: vi.fn(),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.resetAllMocks();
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
});
