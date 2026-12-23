// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMediaRecorderRecording } from "../../../src/recording/media-recorder/createMediaRecorderRecording";
import { FakeMediaRecorder, createCapture } from "./helpers";
import { installMediaRecorderStubs } from "./stubs";

describe("MediaRecorder fallback size limit", () => {
  beforeEach(installMediaRecorderStubs);

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("uses actual encoded chunk bytes and notifies once", () => {
    const onSizeLimit = vi.fn();
    const { capture } = createCapture();
    createMediaRecorderRecording(capture, {
      settings: { sizeBudgetBytes: 100 },
      onSizeLimit,
    });
    const recorder = FakeMediaRecorder.instances[0];

    recorder.ondataavailable?.({ data: new Blob(["x".repeat(50)]) });
    expect(onSizeLimit).not.toHaveBeenCalled();

    recorder.ondataavailable?.({ data: new Blob(["y".repeat(50)]) });
    recorder.ondataavailable?.({ data: new Blob(["z".repeat(50)]) });

    expect(onSizeLimit).toHaveBeenCalledTimes(1);
  });

  it("ignores empty chunks", () => {
    const onSizeLimit = vi.fn();
    const { capture } = createCapture();
    createMediaRecorderRecording(capture, {
      settings: { sizeBudgetBytes: 1 },
      onSizeLimit,
    });
    const recorder = FakeMediaRecorder.instances[0];

    recorder.ondataavailable?.({ data: new Blob([]) });

    expect(onSizeLimit).not.toHaveBeenCalled();
  });
});
