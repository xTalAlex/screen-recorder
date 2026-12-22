// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMediaRecorderRecording } from "../../../src/recording/fallback/createMediaRecorderRecording";

import { FakeMediaRecorder, createCapture } from "./helpers";

describe("createMediaRecorderRecording", () => {
  beforeEach(() => {
    FakeMediaRecorder.instances = [];
    vi.useFakeTimers();
    vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
    vi.stubGlobal(
      "MediaStream",
      class {
        constructor(public tracks: unknown[]) {}
        getTracks() {
          return this.tracks;
        }
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("records chunks and returns a blob on stop", async () => {
    const { capture } = createCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0];

    recorder.ondataavailable?.({ data: new Blob(["abc"]) });
    const result = await recording.stop();

    expect(recording.mode).toBe("mediarecorder");
    expect(recorder.options.mimeType).toBe("video/webm;codecs=vp9,opus");
    expect(result.mimeType).toBe("video/webm;codecs=vp9,opus");
    expect(result.blob.size).toBe(3);
    expect(result.durationMs).toBeGreaterThanOrEqual(1);
  });

  it("pauses and resumes the underlying recorder", () => {
    const { capture } = createCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0];

    recording.pause();
    expect(recorder.state).toBe("paused");

    recording.resume();
    expect(recorder.state).toBe("recording");
  });

  it("cancels the recording and stops capture tracks", async () => {
    const { capture, tracks } = createCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0];

    await recording.cancel();

    expect(recorder.state).toBe("inactive");
    expect(tracks[0].stop).toHaveBeenCalledTimes(1);
  });

  it("throws when no supported MIME type is available", () => {
    FakeMediaRecorder.isTypeSupported.mockReturnValue(false);
    const { capture } = createCapture();

    expect(() => createMediaRecorderRecording(capture)).toThrow(
      "Screen recording is not supported by this browser",
    );
  });
});
