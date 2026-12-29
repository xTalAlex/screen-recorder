// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { AUDIO_RESUME_TIMEOUT_MS } from "@src/capture/screen/captureAudioMix";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubAudioContext, stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen options and fallbacks", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("uses a custom frame rate when provided", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([]));

    await captureScreen({ frameRateFps: 24 });

    expect(media.getDisplayMedia).toHaveBeenCalledWith({
      video: { frameRate: { ideal: 24, max: 24 } },
      audio: true,
    });
  });

  it("returns a null audio track when no audio is shared", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([]));

    const onWarning = vi.fn();
    const capture = await captureScreen({ onWarning });

    expect(capture.audioTrack).toBeNull();
    expect(capture.videoTrack).toBe(screenVideo);
    expect(onWarning).toHaveBeenCalledWith({
      code: "silent-recording",
      message: "Screen recording has no audio; the recording will be silent",
    });
  });

  it("distinguishes a disabled microphone from an empty audio capture", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo]));
    const onWarning = vi.fn();

    await captureScreen({ microphone: false, onWarning });

    expect(onWarning).toHaveBeenCalledWith({
      code: "silent-recording",
      message:
        "Screen recording has no audio and microphone capture is disabled; the recording will be silent",
    });
  });

  it("warns and keeps recording when resuming audio times out", async () => {
    vi.useFakeTimers();
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    const micAudio = createFakeTrack("audio");
    const mixedAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo, screenAudio]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio]));
    const { context } = stubAudioContext(mixedAudio);
    context.resume.mockReturnValue(new Promise(() => {}));
    const onWarning = vi.fn();

    const pending = captureScreen({ onWarning });
    await vi.advanceTimersByTimeAsync(AUDIO_RESUME_TIMEOUT_MS);
    const capture = await pending;

    expect(capture.audioTrack).toBe(mixedAudio);
    expect(onWarning).toHaveBeenCalledWith({
      code: "audio-context-resume-failed",
      message: "Audio context could not resume; recording may be silent",
      cause: expect.any(Error),
    });
  });
});
