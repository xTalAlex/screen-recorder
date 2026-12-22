// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "../../../src/capture";
import { DEFAULT_FRAME_RATE_FPS } from "../../../src/settings";

import {
  createFakeMediaStream,
  createFakeTrack,
  stubAudioContext,
  stubMediaStream,
} from "./helpers";

describe("captureScreen", () => {
  let getDisplayMediaMock: ReturnType<typeof vi.fn>;
  let getUserMediaMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getDisplayMediaMock = vi.fn();
    getUserMediaMock = vi.fn();
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getDisplayMedia: getDisplayMediaMock,
        getUserMedia: getUserMediaMock,
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("captures screen video and mixes microphone and system audio", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    const micAudio = createFakeTrack("audio");
    const mixedAudio = createFakeTrack("audio");
    const screenStream = createFakeMediaStream([screenVideo, screenAudio]);
    const micStream = createFakeMediaStream([micAudio]);
    getDisplayMediaMock.mockResolvedValue(screenStream);
    getUserMediaMock.mockResolvedValue(micStream);
    const { context } = stubAudioContext(mixedAudio);

    const capture = await captureScreen();

    expect(getDisplayMediaMock).toHaveBeenCalledWith({
      video: {
        frameRate: {
          ideal: DEFAULT_FRAME_RATE_FPS,
          max: DEFAULT_FRAME_RATE_FPS * 2,
        },
      },
      audio: true,
    });
    expect(getUserMediaMock).toHaveBeenCalledWith({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    expect(capture.videoTrack).toBe(screenVideo);
    expect(capture.audioTrack).toBe(mixedAudio);
    expect(context.createMediaStreamSource).toHaveBeenCalledTimes(2);
    expect(context.resume).toHaveBeenCalled();

    capture.release();
    expect(screenVideo.stop).toHaveBeenCalled();
    expect(screenAudio.stop).toHaveBeenCalled();
    expect(micAudio.stop).toHaveBeenCalled();
    expect(context.close).toHaveBeenCalled();

    capture.release();
    expect(screenVideo.stop).toHaveBeenCalledTimes(1);
  });
});
