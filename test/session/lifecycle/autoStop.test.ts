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

describe("recorder session automatic stops", () => {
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
    vi.resetAllMocks();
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
});
