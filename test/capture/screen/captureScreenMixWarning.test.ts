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

  it("names the retained and dropped tracks when mixing fails", async () => {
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
    expect(onWarning).toHaveBeenCalledWith(
      expect.stringContaining("System Audio"),
      expect.any(Error),
    );
    expect(onWarning.mock.calls[0]?.[0]).toContain("dropping 1 track(s)");
  });
});
