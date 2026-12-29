// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubAudioContext, stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen audio degradation windows", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("degrades when a sole optional microphone dies just before resume", async () => {
    stubMediaStream();
    media.getDisplayMedia.mockResolvedValue(createFakeMediaStream([createFakeTrack("video")]));
    let reads = 0;
    const micAudio = {
      kind: "audio",
      get readyState() {
        reads += 1;
        return reads <= 3 ? "live" : "ended";
      },
      stop: vi.fn(),
    };
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio as never]));

    const capture = await captureScreen({ onWarning: vi.fn() });

    expect(capture.micStream).toBeNull();
    expect(capture.audioTrack).toBeNull();
    expect(micAudio.stop).toHaveBeenCalled();
  });

  it("warns for silence when the mixer destination dies during resume", async () => {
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
      mixed.readyState = "ended";
    });
    const onWarning = vi.fn();

    const capture = await captureScreen({ onWarning });

    expect(capture.audioTrack).toBeNull();
    expect(onWarning).toHaveBeenCalledWith(
      "Screen recording has no audio; the recording will be silent",
      undefined,
    );
  });
});
