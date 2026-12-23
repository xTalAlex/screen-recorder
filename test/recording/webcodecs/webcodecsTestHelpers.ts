import { encoderPlanMocks, mediabunnyState } from "./fixture";

/** Resets fake mediabunny state and encoder plan responses between tests. */
export function resetWebCodecsFixture(): void {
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
}

type PacketHandler = (packet: { byteLength: number }) => void;

/** Returns the encoded packet callback registered by the video source. */
export function getVideoPacketHandler(): PacketHandler {
  return mediabunnyState.videoConfig?.onEncodedPacket as PacketHandler;
}
