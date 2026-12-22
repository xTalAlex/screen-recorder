// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "../../../src/capture";

import {
  createFakeMediaStream,
  createFakeTrack,
  stubMediaStream,
} from "./helpers";

describe("captureScreen microphone handling", () => {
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

  it("rejects and releases screen tracks when microphone is required", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    getDisplayMediaMock.mockResolvedValue(
      createFakeMediaStream([screenVideo, screenAudio]),
    );
    const denied = new Error("mic denied");
    getUserMediaMock.mockRejectedValue(denied);

    await expect(captureScreen({ requireMicrophone: true })).rejects.toBe(
      denied,
    );
    expect(screenVideo.stop).toHaveBeenCalledTimes(1);
    expect(screenAudio.stop).toHaveBeenCalledTimes(1);
  });

  it("reports optional microphone errors and keeps recording", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    getDisplayMediaMock.mockResolvedValue(
      createFakeMediaStream([screenVideo, screenAudio]),
    );
    const denied = new Error("mic denied");
    getUserMediaMock.mockRejectedValue(denied);
    const onMicrophoneError = vi.fn();

    const capture = await captureScreen({ onMicrophoneError });

    expect(onMicrophoneError).toHaveBeenCalledWith(denied);
    expect(capture.micStream).toBeNull();
    expect(capture.audioTrack).toBe(screenAudio);
  });
});
