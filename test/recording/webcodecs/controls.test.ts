// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createWebCodecsRecording } from "../../../src/recording/webcodecs/createWebCodecsRecording";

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

describe("WebCodecs recording controls", () => {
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

  it("guards stop after cancel and makes cancel idempotent", async () => {
    const recording = await createWebCodecsRecording(createFakeCapture(), {});

    await recording?.cancel();
    await recording?.cancel();

    expect(mediabunnyState.videoSource.close).toHaveBeenCalledTimes(1);
    expect(mediabunnyState.output.cancel).toHaveBeenCalledTimes(1);
    await expect(recording?.stop()).rejects.toThrow(
      "Screen recording was cancelled",
    );
  });

  it("cancels the output on setup failures without stopping capture tracks", async () => {
    mediabunnyState.output.start.mockRejectedValueOnce(
      new Error("start failed"),
    );
    const capture = createFakeCapture();

    await expect(createWebCodecsRecording(capture, {})).rejects.toThrow(
      "start failed",
    );

    expect(mediabunnyState.output.cancel).toHaveBeenCalled();
    expect(capture.videoTrack.stop).not.toHaveBeenCalled();
    expect(capture.release).not.toHaveBeenCalled();
  });
});
