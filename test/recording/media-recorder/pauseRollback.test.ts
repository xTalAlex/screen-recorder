// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMediaRecorderRecording } from "@src/recording/media-recorder/createMediaRecorderRecording";
import { createFakeCapture } from "./helpers/fakeCapture";
import { FakeMediaRecorder } from "./helpers/fakeMediaRecorder";
import { installMediaRecorderStubs } from "./helpers/mediaRecorderStubs";

describe("MediaRecorder pause and resume clock updates", () => {
  let now = 0;

  beforeEach(() => {
    installMediaRecorderStubs();
    now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps the elapsed clock running when pause throws", async () => {
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0]!;
    recorder.pause = () => {
      throw new Error("pause failed");
    };

    recorder.ondataavailable?.({ data: new Blob(["data"]) });
    now = 1000;
    expect(() => recording.pause()).toThrow("pause failed");
    now = 2000;
    const result = await recording.stop();

    expect(result.durationMs).toBe(2000);
  });

  it("keeps the elapsed clock paused when resume throws", async () => {
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);
    const recorder = FakeMediaRecorder.instances[0]!;

    recorder.ondataavailable?.({ data: new Blob(["data"]) });
    now = 1000;
    recording.pause();
    recorder.resume = () => {
      throw new Error("resume failed");
    };
    now = 2000;
    expect(() => recording.resume()).toThrow("resume failed");
    now = 3000;
    const result = await recording.stop();

    expect(result.durationMs).toBe(1000);
  });
});
