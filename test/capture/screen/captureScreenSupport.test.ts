// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "../../../src/capture/screen";
import {
  createFakeMediaStream,
  createFakeTrack,
  stubMediaStream,
} from "./helpers/helpers";
import { installNavigatorMock } from "./helpers/navigatorMock";

describe("captureScreen support and audio fallback", () => {
  let media: ReturnType<typeof installNavigatorMock>;

  beforeEach(() => {
    media = installNavigatorMock();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the screen audio track when microphone access is denied", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(
      createFakeMediaStream([screenVideo, screenAudio]),
    );
    media.getUserMedia.mockRejectedValue(new Error("denied"));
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
});
