// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMediaRecorderRecording } from "@src/recording/media-recorder/createMediaRecorderRecording";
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
});
