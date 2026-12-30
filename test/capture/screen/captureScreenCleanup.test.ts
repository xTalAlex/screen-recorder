// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubAudioContext, stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen cleanup on failure", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps recording when onMicrophoneError throws", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo, screenAudio]));
    media.getUserMedia.mockRejectedValue(new Error("mic denied"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const capture = await captureScreen({
      onMicrophoneError: () => {
        throw new Error("callback failed");
      },
    });

    expect(capture.videoTrack).toBe(screenVideo);
    expect(screenVideo.stop).not.toHaveBeenCalled();
  });

  it("fails immediately and stops tracks when video track is missing", async () => {
    stubMediaStream();
    const screenAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenAudio]));

    await expect(captureScreen()).rejects.toThrow("Screen stream does not contain a video track");
    expect(media.getUserMedia).not.toHaveBeenCalled();
    expect(screenAudio.stop).toHaveBeenCalledTimes(1);
  });

  it("closes the mixer context and falls back when audio mixing fails", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    const micAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo, screenAudio]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio]));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { context } = stubAudioContext(createFakeTrack("audio"), {
      sourceError: new Error("mixer failed"),
    });

    const capture = await captureScreen();

    expect(capture.audioTrack).toBe(screenAudio);
    expect(context.close).toHaveBeenCalledTimes(1);
  });
});
