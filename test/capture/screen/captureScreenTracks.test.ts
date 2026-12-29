// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen live track validation", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("rejects and releases tracks when the video track ends during the mic prompt", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const micAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo]));
    media.getUserMedia.mockImplementation(async () => {
      screenVideo.readyState = "ended";
      return createFakeMediaStream([micAudio]);
    });

    await expect(captureScreen()).rejects.toThrow("Screen capture video track ended");
    expect(screenVideo.stop).toHaveBeenCalled();
    expect(micAudio.stop).toHaveBeenCalled();
  });

  it("drops audio tracks that ended during capture and warns", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const endedAudio = createFakeTrack("audio", { readyState: "ended" });
    const micAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo, endedAudio]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio]));
    const onWarning = vi.fn();

    const capture = await captureScreen({ onWarning });

    expect(capture.audioTrack).toBe(micAudio);
    expect(onWarning).toHaveBeenCalledWith({
      code: "discarded-audio-tracks",
      message: "Discarded audio tracks that ended during capture",
    });
  });
});
