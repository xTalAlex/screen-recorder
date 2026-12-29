// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { isCaptureCancelled } from "@src/errors";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen microphone handling", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects and releases screen tracks when microphone is required", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo, screenAudio]));
    const denied = new Error("mic denied");
    denied.name = "NotAllowedError";
    media.getUserMedia.mockRejectedValue(denied);

    await expect(captureScreen({ requireMicrophone: true })).rejects.toBe(denied);
    expect(isCaptureCancelled(denied)).toBe(false);
    expect(screenVideo.stop).toHaveBeenCalledTimes(1);
    expect(screenAudio.stop).toHaveBeenCalledTimes(1);
  });

  it("reports optional microphone errors and keeps recording", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo, screenAudio]));
    const denied = new Error("mic denied");
    media.getUserMedia.mockRejectedValue(denied);
    const onMicrophoneError = vi.fn();

    const capture = await captureScreen({ onMicrophoneError });

    expect(onMicrophoneError).toHaveBeenCalledWith(denied);
    expect(capture.micStream).toBeNull();
    expect(capture.audioTrack).toBe(screenAudio);
  });
});
