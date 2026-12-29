// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen privacy options", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("skips microphone capture when microphone is disabled", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo]));

    const capture = await captureScreen({ microphone: false });

    expect(media.getUserMedia).not.toHaveBeenCalled();
    expect(capture.micStream).toBeNull();
    expect(capture.audioTrack).toBeNull();
  });

  it("rejects contradictory microphone options before capturing", async () => {
    await expect(captureScreen({ microphone: false, requireMicrophone: true })).rejects.toThrow(
      "requireMicrophone cannot be true when microphone is false",
    );
    expect(media.getDisplayMedia).not.toHaveBeenCalled();
  });

  it("rejects invalid numeric capture options before capturing", async () => {
    await expect(captureScreen({ frameRateFps: 0 })).rejects.toBeInstanceOf(RangeError);
    expect(media.getDisplayMedia).not.toHaveBeenCalled();
  });

  it("forwards size hints to the screen capture request", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([]));

    await captureScreen({ maxVideoWidth: 1280, maxVideoHeight: 720 });

    expect(media.getDisplayMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        video: expect.objectContaining({
          width: { ideal: 1280, max: 1280 },
          height: { ideal: 720, max: 720 },
        }),
      }),
    );
  });
});
