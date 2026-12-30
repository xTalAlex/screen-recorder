// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubAudioContext, stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen support and audio fallback", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the screen audio track when microphone access is denied", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo, screenAudio]));
    media.getUserMedia.mockRejectedValue(new Error("denied"));
    const processedAudio = createFakeTrack("audio");
    const { context } = stubAudioContext(processedAudio);

    const capture = await captureScreen();

    expect(capture.audioTrack).toBe(processedAudio);
    expect(context.createMediaStreamSource).toHaveBeenCalledTimes(1);
  });

  it("fails clearly when screen capture is unsupported", async () => {
    vi.stubGlobal("navigator", { mediaDevices: {} });

    await expect(captureScreen()).rejects.toThrow(
      "Screen capture is not supported by this browser",
    );
  });
});
