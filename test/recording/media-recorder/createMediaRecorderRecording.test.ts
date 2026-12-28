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
    const recorder = FakeMediaRecorder.instances[0]!;

    recorder.ondataavailable?.({ data: new Blob(["abc"]) });
    const result = await recording.stop();

    expect(recording.mode).toBe("mediarecorder");
    expect(recorder.options.mimeType).toBe("video/webm;codecs=vp9");
    expect(result.mimeType).toBe("video/webm;codecs=vp9");
    expect(result.blob.size).toBe(3);
    expect(result.durationMs).toBeGreaterThanOrEqual(1);
  });

  it("preserves the MediaRecorder error as cause on error and stop", async () => {
    const { capture } = createFakeCapture();
    const onError = vi.fn();
    const recording = createMediaRecorderRecording(capture, { onError });
    const recorder = FakeMediaRecorder.instances[0]!;
    const cause = new Error("encoder failed");

    recorder.onerror?.({ error: cause });

    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Screen recording failed", cause }),
    );

    recorder.stop = () => {
      recorder.state = "inactive";
    };
    const stopped = recording.stop();
    recorder.onerror?.({ error: cause });
    await expect(stopped).rejects.toMatchObject({
      message: "Screen recording failed",
      cause,
    });
  });

  it("pauses and resumes the underlying recorder", () => {
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0]!;

    recording.pause();
    expect(recorder.state).toBe("paused");

    recording.resume();
    expect(recorder.state).toBe("recording");
  });
});

describe("MediaRecorder MIME selection", () => {
  beforeEach(installMediaRecorderStubs);

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("prefers an audio-capable MIME type when audio is captured", () => {
    const { capture } = createFakeCapture();
    (capture as { audioTrack: unknown }).audioTrack = {
      kind: "audio",
      readyState: "live",
    };

    createMediaRecorderRecording(capture);

    expect(FakeMediaRecorder.instances[0]!.options.mimeType).toBe("video/webm;codecs=vp9,opus");
  });
});
