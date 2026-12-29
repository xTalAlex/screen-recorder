// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMediaRecorderRecording } from "@src/recording/media-recorder/createMediaRecorderRecording";
import { createFakeCapture } from "./helpers/fakeCapture";
import { installMediaRecorderStubs } from "./helpers/mediaRecorderStubs";

describe("MediaRecorder empty results", () => {
  beforeEach(installMediaRecorderStubs);

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("rejects a stop that produced no data", async () => {
    const { capture } = createFakeCapture();
    const recording = createMediaRecorderRecording(capture);

    await expect(recording.stop()).rejects.toThrow("Screen recording produced no data");
  });
});
