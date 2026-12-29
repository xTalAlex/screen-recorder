// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen mixer fallback warning", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reports dropped tracks without exposing labels", async () => {
    stubMediaStream();
    const screenVideo = createFakeTrack("video");
    const screenAudio = createFakeTrack("audio", { label: "System Audio" });
    const micAudio = createFakeTrack("audio", { label: "USB Mic" });
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([screenVideo, screenAudio]));
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio]));
    vi.stubGlobal(
      "AudioContext",
      vi.fn(function FailingAudioContext() {
        return {
          createMediaStreamDestination: () => ({
            stream: createFakeMediaStream([createFakeTrack("audio")]),
          }),
          createMediaStreamSource: () => {
            throw new Error("mixer failed");
          },
          close: vi.fn().mockResolvedValue(undefined),
        };
      }),
    );
    const onWarning = vi.fn();

    const capture = await captureScreen({ onWarning });

    expect(capture.audioTrack).toBe(screenAudio);
    expect(micAudio.stop).toHaveBeenCalled();
    expect(onWarning).toHaveBeenCalledWith({
      code: "mixer-fallback",
      message:
        "Failed to mix audio tracks; using only the first audio track and dropping 1 track(s)",
      cause: expect.any(Error),
    });
    expect(onWarning).toHaveBeenCalledTimes(1);
  });
});
