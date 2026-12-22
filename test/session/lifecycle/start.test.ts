// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderSession } from "../../../src/session";

import {
  createFakeCapture,
  createRecordingResult,
  type ElapsedMock,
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

describe("recorder session start", () => {
  let fakeCapture: ReturnType<typeof createFakeCapture>;
  let onElapsed: ElapsedMock;
  let onStopped: StoppedMock;
  let onError: ErrorMock;

  beforeEach(() => {
    vi.useFakeTimers();
    fakeCapture = createFakeCapture();
    onElapsed = vi.fn();
    onStopped = vi.fn();
    onError = vi.fn();
    captureMocks.captureScreen.mockResolvedValue(fakeCapture.capture);
    captureMocks.isCaptureCancelled.mockReturnValue(false);
    pipelineMocks.startRecorder.mockResolvedValue({
      mode: "webcodecs",
      stop: vi.fn().mockResolvedValue(createRecordingResult()),
      cancel: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      resume: vi.fn(),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("starts capture with custom settings and applies microphone mute", async () => {
    const session = createRecorderSession({
      maxDurationMs: 500,
      sizeBudgetBytes: 1_000_000,
      frameRateFps: 24,
      onElapsed,
      onStopped,
      onError,
    });

    const started = await session.start({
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
    session.setMicrophoneMuted(false);
    expect(fakeCapture.micTrack.enabled).toBe(true);
    session.dispose();
  });
});
