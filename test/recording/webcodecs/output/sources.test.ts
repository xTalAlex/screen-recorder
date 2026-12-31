import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecordingSources } from "@src/recording/webcodecs/output/sources";
import { DEFAULT_RECORDER_SETTINGS } from "@src/settings";
import { fakeMediabunnyModule } from "../helpers/fakeMediabunnyModule";
import {
  createFakeCapture,
  mediabunnyState,
  resetWebCodecsFixture,
} from "../helpers/webcodecsFixture";

describe("createRecordingSources", () => {
  beforeEach(resetWebCodecsFixture);

  afterEach(() => vi.resetAllMocks());

  it("contains capture size changes inside the initial video box", () => {
    createRecordingSources(
      fakeMediabunnyModule as unknown as typeof import("mediabunny"),
      createFakeCapture(),
      { container: "webm", videoCodec: "vp9", audioCodec: null },
      { width: 1280, height: 720, hasAudio: false, settings: DEFAULT_RECORDER_SETTINGS },
      () => {},
    );

    expect(mediabunnyState.videoConfig).toMatchObject({
      sizeChangeBehavior: "contain",
      transform: { width: 1280, height: 720 },
    });
    expect(mediabunnyState.videoConfig?.transform).not.toHaveProperty("fit");
  });

  it("encodes captured audio without a resampling transform", () => {
    const capture = createFakeCapture();
    capture.audioTrack = {
      kind: "audio",
      readyState: "live",
    } as unknown as MediaStreamTrack;

    createRecordingSources(
      fakeMediabunnyModule as unknown as typeof import("mediabunny"),
      capture,
      { container: "webm", videoCodec: "vp9", audioCodec: "opus" },
      { width: 1280, height: 720, hasAudio: true, settings: DEFAULT_RECORDER_SETTINGS },
      () => {},
    );

    expect(mediabunnyState.audioConfig).toMatchObject({ codec: "opus" });
    expect(mediabunnyState.audioConfig).not.toHaveProperty("transform");
  });
});
