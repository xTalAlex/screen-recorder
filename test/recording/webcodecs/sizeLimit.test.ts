// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createWebCodecsRecording } from "../../../src/recording/webcodecs/createWebCodecsRecording";
import {
  AUTO_STOP_SIZE_RATIO,
  DEFAULT_SIZE_BUDGET_BYTES,
} from "../../../src/settings";

import { cleanupAfterEach } from "../../helpers";
import {
  createFakeCapture,
  encoderPlanMocks,
  fakeMediabunnyModule,
  mediabunnyState,
} from "./fixture";

vi.mock("../../../src/encoding", async () => {
  const fixture = await import("./fixture");
  return fixture.encoderPlanMocks;
});
vi.mock("mediabunny", async () => {
  const fixture = await import("./fixture");
  return fixture.fakeMediabunnyModule;
});

cleanupAfterEach();

type PacketHandler = (packet: { byteLength: number }) => void;

function getVideoPacketHandler(): PacketHandler {
  return mediabunnyState.videoConfig?.onEncodedPacket as PacketHandler;
}

describe("WebCodecs recording size limit", () => {
  beforeEach(() => {
    mediabunnyState.buffer = new ArrayBuffer(8);
    mediabunnyState.videoConfig = null;
    mediabunnyState.output.start.mockResolvedValue(undefined);
    mediabunnyState.output.finalize.mockResolvedValue(undefined);
    mediabunnyState.output.getMimeType.mockResolvedValue("video/webm");
    mediabunnyState.output.cancel.mockResolvedValue(undefined);
    encoderPlanMocks.getScaledVideoSize.mockReturnValue({
      width: 1280,
      height: 720,
    });
    encoderPlanMocks.pickEncoderPlan.mockResolvedValue({
      container: "webm",
      videoCodec: "vp9",
      audioCodec: null,
    });
  });

  it("notifies the size limit only once", async () => {
    const onSizeLimit = vi.fn();
    await createWebCodecsRecording(createFakeCapture(), { onSizeLimit });
    const autoStopBytes = Math.round(
      DEFAULT_SIZE_BUDGET_BYTES * AUTO_STOP_SIZE_RATIO,
    );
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
