// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubAudioContext, stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen audio semantics", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("warns when system audio is missing but microphone audio is present", async () => {
    stubMediaStream();
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([createFakeTrack("video")]));
    const micAudio = createFakeTrack("audio");
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio]));
    const onWarning = vi.fn();

    const capture = await captureScreen({ onWarning });

    expect(capture.audioTrack).toBe(micAudio);
    expect(onWarning).toHaveBeenCalledWith({
      code: "system-audio-unavailable",
      message: "Screen audio is unavailable; recording microphone audio only",
    });
  });

  it("does not warn about missing system audio when system audio is disabled", async () => {
    stubMediaStream();
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([createFakeTrack("video")]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([createFakeTrack("audio")]));
    const onWarning = vi.fn();

    await captureScreen({ systemAudio: false, onWarning });

    expect(media.getDisplayMedia.mock.calls[0]?.[0]).toMatchObject({ audio: false });
    expect(onWarning).not.toHaveBeenCalled();
  });

  it("stops and ignores screen audio returned despite systemAudio being disabled", async () => {
    stubMediaStream();
    const screenAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(
      createFakeMediaStream([createFakeTrack("video"), screenAudio]),
    );
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([createFakeTrack("audio")]));

    const capture = await captureScreen({ systemAudio: false });

    expect(screenAudio.stop).toHaveBeenCalled();
    expect(capture.audioTrack).not.toBe(screenAudio);
  });

  it("revalidates source track liveness after resuming the audio context", async () => {
    stubMediaStream();
    const screenAudio = createFakeTrack("audio");
    const micAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(
      createFakeMediaStream([createFakeTrack("video"), screenAudio]),
    );
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio]));
    const mixedAudio = createFakeTrack("audio");
    const { context } = stubAudioContext(mixedAudio);
    context.resume.mockImplementation(async () => {
      micAudio.readyState = "ended";
    });
    const onWarning = vi.fn();

    await captureScreen({ onWarning });

    expect(onWarning).toHaveBeenCalledWith({
      code: "microphone-ended",
      message: "Microphone track ended during capture; continuing without microphone audio",
    });
  });
});
