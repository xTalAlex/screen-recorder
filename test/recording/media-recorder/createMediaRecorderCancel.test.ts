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

  it("cancels the recording and stops capture tracks", async () => {
    const { capture, tracks } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0];

    await recording.cancel();

    expect(recorder.state).toBe("inactive");
    expect(tracks[0].stop).toHaveBeenCalledTimes(1);
  });

  it("throws when no supported MIME type is available", () => {
    FakeMediaRecorder.isTypeSupported.mockReturnValue(false);
    const { capture } = createFakeCapture();

    expect(() => createMediaRecorderRecording(capture)).toThrow(
      "Screen recording is not supported by this browser",
    );
  });
});
