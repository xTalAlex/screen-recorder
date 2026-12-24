// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createWebCodecsRecording } from "@src/recording/webcodecs/createWebCodecsRecording";
import { AUTO_STOP_SIZE_RATIO, DEFAULT_SIZE_BUDGET_BYTES } from "@src/settings";
import { createFakeCapture } from "./helpers/webcodecsFixture";
import { getVideoPacketHandler, resetWebCodecsFixture } from "./helpers/webcodecsFixture";

vi.mock("@src/encoding", async () => (await import("./helpers/webcodecsFixture")).encoderPlanMocks);
vi.mock(
  "mediabunny",
  async () => (await import("./helpers/fakeMediabunnyModule")).fakeMediabunnyModule,
);

describe("WebCodecs recording size limit", () => {
  beforeEach(resetWebCodecsFixture);

  afterEach(() => vi.resetAllMocks());

  it("notifies the size limit only once", async () => {
    const onSizeLimit = vi.fn();
    await createWebCodecsRecording(createFakeCapture(), { onSizeLimit });
    const autoStopBytes = Math.round(DEFAULT_SIZE_BUDGET_BYTES * AUTO_STOP_SIZE_RATIO);
    const onEncodedPacket = getVideoPacketHandler();

    onEncodedPacket({ byteLength: autoStopBytes });
    onEncodedPacket({ byteLength: 1_000_000 });

    expect(onSizeLimit).toHaveBeenCalledTimes(1);
  });

  it("uses a custom size budget when provided", async () => {
    const onSizeLimit = vi.fn();
    await createWebCodecsRecording(createFakeCapture(), {
      onSizeLimit,
      settings: { sizeBudgetBytes: 1_000_000 },
    });
    const onEncodedPacket = getVideoPacketHandler();

    onEncodedPacket({ byteLength: 900_000 });
    onEncodedPacket({ byteLength: 100_000 });

    expect(onSizeLimit).toHaveBeenCalledTimes(1);
  });
});
