// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubAudioContext, stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen microphone liveness", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects required microphone capture when the stream has no live track", async () => {
    stubMediaStream();
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([createFakeTrack("video")]));
    const deadTrack = createFakeTrack("audio", { readyState: "ended" });
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([deadTrack]));

    await expect(captureScreen({ requireMicrophone: true })).rejects.toMatchObject({
      message: "Microphone capture returned no live audio track",
    });
    expect(deadTrack.stop).toHaveBeenCalled();
  });

  it("rejects a required microphone that dies while resuming audio", async () => {
    stubMediaStream();
    const screenAudio = createFakeTrack("audio");
    const micAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(
      createFakeMediaStream([createFakeTrack("video"), screenAudio]),
    );
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio]));
    const mixed = createFakeTrack("audio");
    const { context } = stubAudioContext(mixed);
    context.resume.mockImplementation(async () => {
      micAudio.readyState = "ended";
    });

    await expect(captureScreen({ requireMicrophone: true, onWarning: vi.fn() })).rejects.toThrow(
      "Required microphone track ended during capture",
    );
  });

  it("drops an optional microphone that dies during capture", async () => {
    stubMediaStream();
    const screenAudio = createFakeTrack("audio");
    const micAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(
      createFakeMediaStream([createFakeTrack("video"), screenAudio]),
    );
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio]));
    const mixed = createFakeTrack("audio");
    const { context } = stubAudioContext(mixed);
    context.resume.mockImplementation(async () => {
      micAudio.readyState = "ended";
    });

    const capture = await captureScreen({ onWarning: vi.fn() });

    expect(capture.micStream).toBeNull();
    expect(micAudio.stop).toHaveBeenCalled();
  });

  it("treats an empty optional microphone stream as a microphone error", async () => {
    stubMediaStream();
    const screenAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(
      createFakeMediaStream([createFakeTrack("video"), screenAudio]),
    );
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([]));
    const onMicrophoneError = vi.fn();

    const capture = await captureScreen({ onMicrophoneError });

    expect(capture.micStream).toBeNull();
    expect(capture.audioTrack).toBe(screenAudio);
    expect(onMicrophoneError).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Microphone capture returned no live audio track" }),
    );
  });
});
