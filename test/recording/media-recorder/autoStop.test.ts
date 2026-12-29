// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMediaRecorderRecording } from "@src/recording/media-recorder/createMediaRecorderRecording";
import { createFakeCapture } from "./helpers/fakeCapture";
import { FakeMediaRecorder } from "./helpers/fakeMediaRecorder";
import { installMediaRecorderStubs } from "./helpers/mediaRecorderStubs";

describe("MediaRecorder spontaneous stop", () => {
  beforeEach(installMediaRecorderStubs);

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("installs the stop handler before an explicit stop is requested", () => {
    const { capture } = createFakeCapture();
    createMediaRecorderRecording(capture);

    expect(FakeMediaRecorder.instances[0]!.onstop).toEqual(expect.any(Function));
  });

  it("returns accumulated chunks when the recorder stopped by itself", async () => {
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0]!;
    recorder.ondataavailable?.({ data: new Blob(["partial"]) });
    recorder.state = "inactive";
    recorder.onstop?.();

    const result = await recording.stop();

    expect(result.blob.size).toBe(7);
    expect(result.mimeType).toBe("video/webm;codecs=vp9");
  });

  it("awaits a spontaneous stop when track end requests stop first", async () => {
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0]!;
    recorder.ondataavailable?.({ data: new Blob(["partial"]) });
    recorder.state = "inactive";

    const stopping = recording.stop();
    recorder.onstop?.();

    await expect(stopping).resolves.toMatchObject({ blob: expect.any(Blob) });
    expect(recorder.onstop).toBeNull();
  });
});
