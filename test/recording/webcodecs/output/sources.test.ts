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
});
