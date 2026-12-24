// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen options and fallbacks", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses a custom frame rate when provided", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([]));

    await captureScreen({ frameRateFps: 24 });

    expect(media.getDisplayMedia).toHaveBeenCalledWith({
      video: { frameRate: { ideal: 24, max: 48 } },
      audio: true,
    });
  });

  it("returns a null audio track when no audio is shared", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([]));

    const capture = await captureScreen();

    expect(capture.audioTrack).toBeNull();
    expect(capture.videoTrack).toBe(screenVideo);
  });
});
