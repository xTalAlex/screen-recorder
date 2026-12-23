// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "../../../src/capture/screen";
import {
  createFakeMediaStream,
  createFakeTrack,
  stubAudioContext,
  stubMediaStream,
} from "./helpers/helpers";
import { installNavigatorMock } from "./helpers/navigatorMock";

describe("captureScreen release", () => {
  let media: ReturnType<typeof installNavigatorMock>;

  beforeEach(() => {
    media = installNavigatorMock();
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
    media.getDisplayMedia.mockResolvedValue(
      createFakeMediaStream([screenVideo, screenAudio]),
    );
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
