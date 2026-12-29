// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen optional microphone degradation", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("succeeds without audio when a sole optional microphone ends before mixing", async () => {
    stubMediaStream();
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([createFakeTrack("video")]));
    let reads = 0;
    const micAudio = {
      kind: "audio",
      get readyState() {
        reads += 1;
        return reads <= 1 ? "live" : "ended";
      },
      stop: vi.fn(),
    };
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio as never]));
    const onWarning = vi.fn();

    const capture = await captureScreen({ onWarning });

    expect(capture.micStream).toBeNull();
    expect(capture.audioTrack).toBeNull();
    expect(micAudio.stop).toHaveBeenCalled();
  });
});
