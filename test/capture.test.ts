// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  captureScreen,
  isCaptureCancelled,
  isRecordingSupported,
} from "../src/capture";
import { DEFAULT_FRAME_RATE_FPS } from "../src/settings";

import { cleanupAfterEach } from "./helpers";

cleanupAfterEach();

interface FakeTrack {
  kind: "audio" | "video";
  stop: ReturnType<typeof vi.fn>;
}

function createFakeTrack(kind: FakeTrack["kind"]): FakeTrack {
  return { kind, stop: vi.fn() };
}

function createFakeMediaStream(tracks: FakeTrack[] = []) {
  const list = [...tracks];
  return {
    getTracks: () => list,
    getAudioTracks: () => list.filter((track) => track.kind === "audio"),
    getVideoTracks: () => list.filter((track) => track.kind === "video"),
  };
}

function stubMediaStream() {
  const MediaStreamStub = vi.fn(function FakeMediaStream(tracks: FakeTrack[]) {
    return createFakeMediaStream(tracks ?? []);
  });
  vi.stubGlobal("MediaStream", MediaStreamStub);
  return MediaStreamStub;
}

function stubAudioContext(destinationTrack: FakeTrack) {
  const source = { connect: vi.fn() };
  const destination = {
    stream: createFakeMediaStream([destinationTrack]),
  };
  const context = {
    createMediaStreamSource: vi.fn(() => source),
    createMediaStreamDestination: vi.fn(() => destination),
    resume: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
  const AudioContextStub = vi.fn(function FakeAudioContext() {
    return context;
  });
  vi.stubGlobal("AudioContext", AudioContextStub);
  return { context, source, destination };
}

describe("screen recording capture", () => {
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
    vi.stubGlobal("VideoEncoder", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("checks browser recording support", () => {
    expect(isRecordingSupported()).toBe(true);

    vi.stubGlobal("navigator", { mediaDevices: {} });
    expect(isRecordingSupported()).toBe(false);
  });

  it("recognizes cancelled capture errors", () => {
    expect(isCaptureCancelled({ name: "NotAllowedError" })).toBe(true);
    expect(isCaptureCancelled({ name: "AbortError" })).toBe(true);
    expect(isCaptureCancelled(new Error("other"))).toBe(false);
    expect(isCaptureCancelled(null)).toBe(false);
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
