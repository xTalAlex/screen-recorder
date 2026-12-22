// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderSession } from "../../../src/session";

import {
  createFakeCapture,
  createRecordingResult,
  type ErrorMock,
} from "./fakes";

const captureMocks = vi.hoisted(() => ({
  captureScreen: vi.fn(),
  isCaptureCancelled: vi.fn(),
}));
const pipelineMocks = vi.hoisted(() => ({ startRecorder: vi.fn() }));

vi.mock("../../../src/capture", () => captureMocks);
vi.mock("../../../src/recording", () => pipelineMocks);

describe("recorder session capture errors", () => {
  let onError: ErrorMock;
  let session: ReturnType<typeof createRecorderSession>;

  beforeEach(() => {
    const fakeCapture = createFakeCapture();
    onError = vi.fn();
    captureMocks.captureScreen.mockResolvedValue(fakeCapture.capture);
    captureMocks.isCaptureCancelled.mockImplementation(
      (error: unknown) =>
        (error as { name?: string } | null)?.name === "NotAllowedError",
    );
    pipelineMocks.startRecorder.mockResolvedValue({
      mode: "webcodecs",
      stop: vi.fn().mockResolvedValue(createRecordingResult()),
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
});
