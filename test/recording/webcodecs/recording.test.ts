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

describe("createWebCodecsRecording", () => {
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

  it("returns null when no encoder plan is available", async () => {
    encoderPlanMocks.pickEncoderPlan.mockResolvedValue(null);

    const recording = await createWebCodecsRecording(createFakeCapture(), {});

    expect(recording).toBeNull();
    expect(fakeMediabunnyModule.Output).not.toHaveBeenCalled();
  });

  it("stops and returns the encoded blob", async () => {
    const capture = createFakeCapture();
    const recording = await createWebCodecsRecording(capture, {});

    const result = await recording?.stop();

    expect(recording?.mode).toBe("webcodecs");
    expect(result?.mimeType).toBe("video/webm");
    expect(result?.blob.size).toBe(8);
    expect(mediabunnyState.videoSource.close).toHaveBeenCalled();
    expect(mediabunnyState.output.finalize).toHaveBeenCalled();
    expect(capture.release).not.toHaveBeenCalled();
  });

  it("rejects when no encoded data is produced", async () => {
    mediabunnyState.buffer = null;
    const recording = await createWebCodecsRecording(createFakeCapture(), {});

    await expect(recording?.stop()).rejects.toThrow(
      "Screen recording produced no data",
    );
  });
});
