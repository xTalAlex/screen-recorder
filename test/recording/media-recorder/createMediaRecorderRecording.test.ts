// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMediaRecorderRecording } from "@src/recording/media-recorder/createMediaRecorderRecording";
import { createFakeCapture } from "./helpers/fakeCapture";
import { FakeMediaRecorder } from "./helpers/fakeMediaRecorder";
import { installMediaRecorderStubs } from "./helpers/mediaRecorderStubs";

describe("createMediaRecorderRecording", () => {
  beforeEach(installMediaRecorderStubs);

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("records chunks and returns a blob on stop", async () => {
    const { capture } = createFakeCapture();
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
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0];

    recording.pause();
    expect(recorder.state).toBe("paused");

    recording.resume();
    expect(recorder.state).toBe("recording");
  });
});
