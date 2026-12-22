// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderSession } from "../../../src/session";

import {
  createFakeCapture,
  createRecordingResult,
  type ErrorMock,
} from "./fakes";
import { createDeferred } from "./stateHelpers";

const captureMocks = vi.hoisted(() => ({
  captureScreen: vi.fn(),
  isCaptureCancelled: vi.fn(),
}));
const pipelineMocks = vi.hoisted(() => ({ startRecorder: vi.fn() }));

vi.mock("../../../src/capture", () => captureMocks);
vi.mock("../../../src/recording", () => pipelineMocks);

describe("recorder session state machine", () => {
  let fakeCapture: ReturnType<typeof createFakeCapture>;
  let stopMock: ReturnType<typeof vi.fn>;
  let onError: ErrorMock;
  let session: ReturnType<typeof createRecorderSession>;

  beforeEach(() => {
    fakeCapture = createFakeCapture();
    stopMock = vi.fn().mockResolvedValue(createRecordingResult());
    onError = vi.fn();
    captureMocks.captureScreen.mockResolvedValue(fakeCapture.capture);
    captureMocks.isCaptureCancelled.mockReturnValue(false);
    pipelineMocks.startRecorder.mockResolvedValue({
      mode: "webcodecs",
      stop: stopMock,
      cancel: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      resume: vi.fn(),
    });
    session = createRecorderSession({
      onElapsed: vi.fn(),
      onStopped: vi.fn(),
      onError,
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("rejects a second start while a session is active", async () => {
    await expect(session.start()).resolves.toBe(true);
    await expect(session.start()).rejects.toThrow("already active");
    expect(captureMocks.captureScreen).toHaveBeenCalledTimes(1);
  });

  it("rejects concurrent starts while capture is pending", async () => {
    const pending = createDeferred<unknown>();
    captureMocks.captureScreen.mockReturnValueOnce(pending.promise);
    const first = session.start();

    await expect(session.start()).rejects.toThrow("already active");
    pending.resolve(fakeCapture.capture);
    await expect(first).resolves.toBe(true);
  });

  it("cancels a pending start when stop is called", async () => {
    const pending = createDeferred<unknown>();
    captureMocks.captureScreen.mockReturnValueOnce(pending.promise);
    const startPromise = session.start();

    await session.stop();
    pending.resolve(fakeCapture.capture);

    await expect(startPromise).resolves.toBe(false);
    expect(pipelineMocks.startRecorder).not.toHaveBeenCalled();
    expect(fakeCapture.capture.release).toHaveBeenCalledTimes(1);
  });

  it("disposes a pending start and rejects future starts", async () => {
    const pending = createDeferred<unknown>();
    captureMocks.captureScreen.mockReturnValueOnce(pending.promise);
    const startPromise = session.start();

    session.dispose();
    pending.resolve(fakeCapture.capture);

    await expect(startPromise).resolves.toBe(false);
    await expect(session.start()).rejects.toThrow("disposed");
    expect(fakeCapture.capture.release).toHaveBeenCalledTimes(1);
  });
});
