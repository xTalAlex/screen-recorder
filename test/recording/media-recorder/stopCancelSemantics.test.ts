// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMediaRecorderRecording } from "@src/recording/media-recorder/createMediaRecorderRecording";
import { createFakeCapture } from "./helpers/fakeCapture";
import { FakeMediaRecorder } from "./helpers/fakeMediaRecorder";
import { installMediaRecorderStubs } from "./helpers/mediaRecorderStubs";

describe("MediaRecorder stop and cancel semantics", () => {
  beforeEach(installMediaRecorderStubs);

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("awaits an in-flight stop before cancel resolves", async () => {
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0]!;
    recorder.stop = () => {
      recorder.state = "inactive";
    };

    recorder.ondataavailable?.({ data: new Blob(["data"]) });
    const stopping = recording.stop();
    let cancelled = false;
    const cancelling = recording.cancel().then(() => {
      cancelled = true;
    });

    await Promise.resolve();
    expect(cancelled).toBe(false);
    recorder.onstop?.();
    await cancelling;

    await expect(stopping).resolves.toMatchObject({ mimeType: "video/webm;codecs=vp9" });
  });

  it("rejects a stop called after cancel with a cancelled error", async () => {
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);

    await recording.cancel();

    await expect(recording.stop()).rejects.toMatchObject({
      name: "AbortError",
      message: "Screen recording was cancelled",
    });
  });

  it("rejects stop when recorder.stop throws", async () => {
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0]!;
    const cause = new Error("stop failed");
    recorder.stop = () => {
      throw cause;
    };

    await expect(recording.stop()).rejects.toMatchObject({
      message: "Screen recording failed",
      cause,
    });
  });

  it("detaches handlers after a successful stop and ignores late events", async () => {
    const { capture } = createFakeCapture();
    const onError = vi.fn();
    const recording = createMediaRecorderRecording(capture, { onError });
    const recorder = FakeMediaRecorder.instances[0]!;
    const lateError = recorder.onerror;
    recorder.ondataavailable?.({ data: new Blob(["data"]) });

    await recording.stop();

    expect(recorder.ondataavailable).toBeNull();
    expect(recorder.onstop).toBeNull();
    expect(recorder.onerror).toBeNull();
    lateError?.({ error: new Error("late failure") });
    expect(onError).not.toHaveBeenCalled();
  });
});
