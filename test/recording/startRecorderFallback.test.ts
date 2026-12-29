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

/** Creates a capture stub with controllable track liveness states. */
function createCapture(readyState = "live", audioState = "live"): ScreenCapture {
  return {
    videoTrack: { kind: "video", readyState },
    audioTrack: { kind: "audio", readyState: audioState },
  } as unknown as ScreenCapture;
}

describe("startRecorder fallback warnings", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("warns when no compatible WebCodecs pair is available", async () => {
    vi.stubGlobal("VideoEncoder", function VideoEncoder() {});
    vi.stubGlobal("AudioEncoder", function AudioEncoder() {});
    mocks.createWebCodecsRecording.mockResolvedValueOnce(null);
    mocks.createMediaRecorderRecording.mockReturnValueOnce({ mode: "mediarecorder" });
    const onWarning = vi.fn();

    await startRecorder(createCapture(), { onWarning });

    expect(onWarning).toHaveBeenCalledTimes(1);
    expect(onWarning).toHaveBeenCalledWith({
      code: "media-recorder-fallback",
      message: expect.stringContaining("without resolution scaling, frame-rate encoding"),
    });
  });

  it("does not fall back when video ended and preserves the WebCodecs cause", async () => {
    vi.stubGlobal("VideoEncoder", function VideoEncoder() {});
    vi.stubGlobal("AudioEncoder", function AudioEncoder() {});
    const capture = createCapture();
    const cause = new Error("webcodecs failed");
    mocks.createWebCodecsRecording.mockImplementationOnce(async () => {
      (capture.videoTrack as { readyState: string }).readyState = "ended";
      throw cause;
    });

    await expect(startRecorder(capture)).rejects.toMatchObject({
      message: "Screen capture video track ended",
      cause,
    });
    expect(mocks.createMediaRecorderRecording).not.toHaveBeenCalled();
  });

  it("falls back video-only when only the audio track ended", async () => {
    vi.stubGlobal("VideoEncoder", function VideoEncoder() {});
    vi.stubGlobal("AudioEncoder", function AudioEncoder() {});
    const capture = createCapture();
    mocks.createWebCodecsRecording.mockImplementationOnce(async () => {
      (capture.audioTrack as { readyState: string }).readyState = "ended";
      return null;
    });
    const onWarning = vi.fn();
    mocks.createWebCodecsRecording.mockResolvedValueOnce(null);
    mocks.createMediaRecorderRecording.mockReturnValueOnce({ mode: "mediarecorder" });

    await startRecorder(capture, { onWarning });

    const fallbackCapture = mocks.createMediaRecorderRecording.mock.calls[0]?.[0];
    expect(fallbackCapture.audioTrack).toBeNull();
    expect(onWarning).toHaveBeenCalledWith({
      code: "audio-ended-before-fallback",
      message: "Audio track ended before MediaRecorder fallback; continuing video-only",
    });
  });
});
