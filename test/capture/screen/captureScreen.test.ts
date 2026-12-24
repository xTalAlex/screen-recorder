// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { DEFAULT_FRAME_RATE_FPS } from "@src/settings";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubAudioContext, stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => vi.unstubAllGlobals());

  it("captures screen video and mixes microphone and system audio", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    const micAudio = createFakeTrack("audio");
    const mixedAudio = createFakeTrack("audio");
    const screenStream = createFakeMediaStream([screenVideo, screenAudio]);
    const micStream = createFakeMediaStream([micAudio]);
    media.getDisplayMedia.mockResolvedValue(screenStream);
    media.getUserMedia.mockResolvedValue(micStream);
    const { context } = stubAudioContext(mixedAudio);

    const capture = await captureScreen();

    expect(media.getDisplayMedia).toHaveBeenCalledWith({
      video: {
        frameRate: {
          ideal: DEFAULT_FRAME_RATE_FPS,
          max: DEFAULT_FRAME_RATE_FPS * 2,
        },
      },
      audio: true,
    });
    expect(media.getUserMedia).toHaveBeenCalledWith({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    expect(capture.videoTrack).toBe(screenVideo);
    expect(capture.audioTrack).toBe(mixedAudio);
    expect(context.createMediaStreamSource).toHaveBeenCalledTimes(2);
    expect(context.resume).toHaveBeenCalled();
  });
});
