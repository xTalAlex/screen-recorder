// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { startRecorder } from "@src/recording/startRecorder";
import type { ScreenCapture } from "@src/capture/screen";

const mocks = vi.hoisted(() => ({
  createWebCodecsRecording: vi.fn(),
  createMediaRecorderRecording: vi.fn(),
}));

vi.mock("@src/recording/webcodecs/createWebCodecsRecording", () => mocks);
vi.mock("@src/recording/media-recorder/createMediaRecorderRecording", () => mocks);

/** Creates a capture stub with a controllable video liveness state. */
function createCapture(readyState = "live"): ScreenCapture {
  return {
    videoTrack: { kind: "video", readyState },
    audioTrack: null,
  } as unknown as ScreenCapture;
}

describe("startRecorder fallback warnings", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("warns when no compatible WebCodecs pair is available", async () => {
    vi.stubGlobal("VideoEncoder", function VideoEncoder() {});
    mocks.createWebCodecsRecording.mockResolvedValueOnce(null);
    mocks.createMediaRecorderRecording.mockReturnValueOnce({ mode: "mediarecorder" });
    const onWarning = vi.fn();

    await startRecorder(createCapture(), { onWarning });

    expect(onWarning).toHaveBeenCalledWith(
      "No compatible WebCodecs codec pair is available, using MediaRecorder fallback",
      undefined,
    );
    expect(onWarning).toHaveBeenCalledWith(
      expect.stringContaining("fallback ignores resolution scaling"),
      undefined,
    );
  });

  it("does not fall back to MediaRecorder when capture tracks ended", async () => {
    vi.stubGlobal("VideoEncoder", function VideoEncoder() {});
    const capture = createCapture();
    mocks.createWebCodecsRecording.mockImplementationOnce(async () => {
      (capture.videoTrack as { readyState: string }).readyState = "ended";
      return null;
    });

    await expect(startRecorder(capture)).rejects.toThrow("Screen capture tracks are not live");
    expect(mocks.createMediaRecorderRecording).not.toHaveBeenCalled();
  });
});
