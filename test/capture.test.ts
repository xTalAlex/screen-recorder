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

describe("screen recording capture", () => {
  let getDisplayMediaMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getDisplayMediaMock = vi.fn();
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getDisplayMedia: getDisplayMediaMock,
        getUserMedia: vi.fn(),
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

  it("captures the screen video track and releases it", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenStream = createFakeMediaStream([screenVideo]);
    getDisplayMediaMock.mockResolvedValue(screenStream);

    const capture = await captureScreen();

    expect(getDisplayMediaMock).toHaveBeenCalledWith({
      video: {
        frameRate: {
          ideal: DEFAULT_FRAME_RATE_FPS,
          max: DEFAULT_FRAME_RATE_FPS * 2,
        },
      },
    });
    expect(capture.videoTrack).toBe(screenVideo);
    expect(capture.screenStream).toBe(screenStream);

    capture.release();
    expect(screenVideo.stop).toHaveBeenCalled();

    capture.release();
    expect(screenVideo.stop).toHaveBeenCalledTimes(1);
  });

  it("uses a custom frame rate when provided", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    getDisplayMediaMock.mockResolvedValue(createFakeMediaStream([screenVideo]));

    await captureScreen({ frameRateFps: 24 });

    expect(getDisplayMediaMock).toHaveBeenCalledWith({
      video: { frameRate: { ideal: 24, max: 48 } },
    });
  });
});
