// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "../../../src/capture";

import {
  createFakeMediaStream,
  createFakeTrack,
  stubMediaStream,
} from "./helpers";

describe("captureScreen options and fallbacks", () => {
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

  it("uses a custom frame rate when provided", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    getDisplayMediaMock.mockResolvedValue(createFakeMediaStream([screenVideo]));
    getUserMediaMock.mockResolvedValue(createFakeMediaStream([]));

    await captureScreen({ frameRateFps: 24 });

    expect(getDisplayMediaMock).toHaveBeenCalledWith({
      video: { frameRate: { ideal: 24, max: 48 } },
      audio: true,
    });
  });

  it("uses the screen audio track when microphone access is denied", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    getDisplayMediaMock.mockResolvedValue(
      createFakeMediaStream([screenVideo, screenAudio]),
    );
    getUserMediaMock.mockRejectedValue(new Error("denied"));
    const AudioContextStub = vi.fn();
    vi.stubGlobal("AudioContext", AudioContextStub);

    const capture = await captureScreen();

    expect(capture.audioTrack).toBe(screenAudio);
    expect(AudioContextStub).not.toHaveBeenCalled();
  });

  it("fails clearly when screen capture is unsupported", async () => {
    vi.stubGlobal("navigator", { mediaDevices: {} });

    await expect(captureScreen()).rejects.toThrow(
      "Screen capture is not supported by this browser",
    );
  });

  it("returns a null audio track when no audio is shared", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    getDisplayMediaMock.mockResolvedValue(createFakeMediaStream([screenVideo]));
    getUserMediaMock.mockResolvedValue(createFakeMediaStream([]));

    const capture = await captureScreen();

    expect(capture.audioTrack).toBeNull();
    expect(capture.videoTrack).toBe(screenVideo);
  });
});
