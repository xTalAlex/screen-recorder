// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubMediaStream } from "./helpers/screenCaptureStubs";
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

  it("stops screen tracks when onMicrophoneError throws", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo, screenAudio]));
    media.getUserMedia.mockRejectedValue(new Error("mic denied"));
    const callbackError = new Error("callback failed");

    await expect(
      captureScreen({
        onMicrophoneError: () => {
          throw callbackError;
        },
      }),
    ).rejects.toBe(callbackError);
    expect(screenVideo.stop).toHaveBeenCalledTimes(1);
    expect(screenAudio.stop).toHaveBeenCalledTimes(1);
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
    const close = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "AudioContext",
      vi.fn(function FakeAudioContext() {
        return {
          createMediaStreamDestination: () => ({
            stream: createFakeMediaStream([createFakeTrack("audio")]),
          }),
          createMediaStreamSource: () => {
            throw new Error("mixer failed");
          },
          close,
        };
      }),
    );

    const capture = await captureScreen();

    expect(capture.audioTrack).toBe(screenAudio);
    expect(close).toHaveBeenCalledTimes(1);
  });
});
