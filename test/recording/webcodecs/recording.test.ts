// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createWebCodecsRecording } from "@src/recording/webcodecs/createWebCodecsRecording";
import { fakeMediabunnyModule } from "./helpers/fakeMediabunnyModule";
import { createFakeCapture, encoderPlanMocks, mediabunnyState } from "./helpers/webcodecsFixture";
import { resetWebCodecsFixture } from "./helpers/webcodecsFixture";

vi.mock("@src/encoding", async () => (await import("./helpers/webcodecsFixture")).encoderPlanMocks);
vi.mock(
  "mediabunny",
  async () => (await import("./helpers/fakeMediabunnyModule")).fakeMediabunnyModule,
);

describe("createWebCodecsRecording", () => {
  beforeEach(resetWebCodecsFixture);

  afterEach(() => vi.resetAllMocks());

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

    await expect(recording?.stop()).rejects.toThrow("Screen recording produced no data");
  });
});
