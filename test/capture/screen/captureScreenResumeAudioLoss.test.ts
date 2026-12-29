// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureScreen } from "@src/capture/screen";
import { createFakeMediaStream, createFakeTrack } from "./helpers/fakeScreenCapture";
import { stubAudioContext, stubMediaStream } from "./helpers/screenCaptureStubs";
import { installNavigatorStubs } from "./helpers/navigatorStubs";

describe("captureScreen resume audio loss", () => {
  let media: ReturnType<typeof installNavigatorStubs>;

  beforeEach(() => {
    media = installNavigatorStubs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reports screen audio tracks that ended while resuming the audio context", async () => {
    stubMediaStream();
    const screenAudio = createFakeTrack("audio");
    const micAudio = createFakeTrack("audio");
    media.getDisplayMedia.mockResolvedValue(
      createFakeMediaStream([createFakeTrack("video"), screenAudio]),
    );
    media.getUserMedia.mockResolvedValue(createFakeMediaStream([micAudio]));
    const mixedAudio = createFakeTrack("audio");
    const { context } = stubAudioContext(mixedAudio);
    context.resume.mockImplementation(async () => {
      screenAudio.readyState = "ended";
    });
    const onWarning = vi.fn();

    await captureScreen({ onWarning });

    expect(onWarning).toHaveBeenCalledWith({
      code: "audio-ended-during-resume",
      message: "Audio tracks ended while resuming audio context",
    });
  });
});
