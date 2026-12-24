// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubAudioContext, stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen release", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("releases all tracks and audio context only once", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    const micAudio = createFakeTrack("audio");
    const mixedAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo, screenAudio]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio]));
    const { context } = stubAudioContext(mixedAudio);

    const capture = await captureScreen();
    capture.release();

    expect(screenVideo.stop).toHaveBeenCalled();
    expect(screenAudio.stop).toHaveBeenCalled();
    expect(micAudio.stop).toHaveBeenCalled();
    expect(context.close).toHaveBeenCalled();

    capture.release();
    expect(screenVideo.stop).toHaveBeenCalledTimes(1);
  });
});
