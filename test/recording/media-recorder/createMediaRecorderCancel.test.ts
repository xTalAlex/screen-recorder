// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMediaRecorderRecording } from "@src/recording/media-recorder/createMediaRecorderRecording";
import { STOP_TIMEOUT_MS } from "@src/recording/timeouts";
import { createFakeCapture } from "./helpers/fakeCapture";
import { FakeMediaRecorder } from "./helpers/fakeMediaRecorder";
import { installMediaRecorderStubs } from "./helpers/mediaRecorderStubs";

describe("createMediaRecorderRecording cancellation and support", () => {
  beforeEach(installMediaRecorderStubs);

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("cancels the recording without stopping caller-owned capture tracks", async () => {
    const { capture, tracks } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0]!;

    await recording.cancel();

    expect(recorder.state).toBe("inactive");
    expect(tracks[0]!.stop).not.toHaveBeenCalled();
  });

  it("uses browser defaults when no MIME type is reported as supported", () => {
    FakeMediaRecorder.isTypeSupported.mockReturnValue(false);
    const { capture } = createFakeCapture();

    const recording = createMediaRecorderRecording(capture);

    expect(recording.mode).toBe("mediarecorder");
    expect(FakeMediaRecorder.instances[0]!.options.mimeType).toBeUndefined();
  });

  it("throws a recording error when the MediaRecorder constructor fails", () => {
    vi.stubGlobal(
      "MediaRecorder",
      Object.assign(
        vi.fn(function FailingRecorder() {
          throw new Error("constructor failed");
        }),
        { isTypeSupported: vi.fn(() => true) },
      ),
    );
    const { capture } = createFakeCapture();

    expect(() => createMediaRecorderRecording(capture)).toThrow("Screen recording failed");
  });

  it("rejects stop and bounds cancel when onstop never fires", async () => {
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0]!;
    recorder.stop = vi.fn();

    const stopping = recording.stop();
    let cancelled = false;
    const cancelling = recording.cancel().then(() => {
      cancelled = true;
    });
    const rejection = expect(stopping).rejects.toThrow("Timed out stopping screen recording");

    await vi.advanceTimersByTimeAsync(STOP_TIMEOUT_MS);
    await rejection;
    await cancelling;

    expect(cancelled).toBe(true);
    expect(recorder.ondataavailable).toBeNull();
    expect(recorder.onstop).toBeNull();
    expect(recorder.onerror).toBeNull();
  });
});
