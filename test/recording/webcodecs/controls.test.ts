// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createWebCodecsRecording } from "@src/recording/webcodecs/createWebCodecsRecording";
import { createFakeCapture, mediabunnyState } from "./helpers/webcodecsFixture";
import { resetWebCodecsFixture } from "./helpers/webcodecsFixture";

vi.mock("@src/encoding", async () => (await import("./helpers/webcodecsFixture")).encoderPlanMocks);
vi.mock(
  "mediabunny",
  async () => (await import("./helpers/fakeMediabunnyModule")).fakeMediabunnyModule,
);

describe("WebCodecs recording controls", () => {
  beforeEach(resetWebCodecsFixture);

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("guards stop after cancel and makes cancel idempotent", async () => {
    const recording = await createWebCodecsRecording(createFakeCapture(), {});

    await recording?.cancel();
    await recording?.cancel();

    expect(mediabunnyState.videoSource.close).toHaveBeenCalledTimes(1);
    expect(mediabunnyState.output.cancel).toHaveBeenCalledTimes(1);
    await expect(recording?.stop()).rejects.toMatchObject({
      name: "AbortError",
      message: "Screen recording was cancelled",
    });
  });

  it("keeps the paused flag unchanged when pause fails", async () => {
    const recording = await createWebCodecsRecording(createFakeCapture(), {});
    mediabunnyState.videoSource.pause.mockImplementationOnce(() => {
      throw new Error("pause failed");
    });

    expect(() => recording?.pause()).toThrow("pause failed");
    recording?.pause();

    expect(mediabunnyState.videoSource.pause).toHaveBeenCalledTimes(2);
  });

  it("rolls back source pause/resume when audio operations fail", async () => {
    const capture = createFakeCapture();
    Object.assign(capture, { audioTrack: { kind: "audio", readyState: "live" } });
    (
      await import("./helpers/webcodecsFixture")
    ).encoderPlanMocks.pickEncoderPlan.mockResolvedValueOnce({
      container: "webm",
      videoCodec: "vp9",
      audioCodec: "opus",
    });
    const recording = await createWebCodecsRecording(capture, {});
    mediabunnyState.audioSource.pause.mockImplementationOnce(() => {
      throw new Error("audio pause failed");
    });

    expect(() => recording?.pause()).toThrow("audio pause failed");
    expect(mediabunnyState.videoSource.pause).toHaveBeenCalledTimes(1);
    expect(mediabunnyState.videoSource.resume).toHaveBeenCalledTimes(1);

    recording?.pause();
    expect(mediabunnyState.videoSource.pause).toHaveBeenCalledTimes(2);
    expect(mediabunnyState.audioSource.pause).toHaveBeenCalledTimes(2);
    mediabunnyState.audioSource.resume.mockImplementationOnce(() => {
      throw new Error("audio resume failed");
    });
    expect(() => recording?.resume()).toThrow("audio resume failed");
    expect(mediabunnyState.videoSource.pause).toHaveBeenCalledTimes(3);
    expect(mediabunnyState.audioSource.pause).toHaveBeenCalledTimes(3);
    recording?.resume();
    expect(mediabunnyState.audioSource.resume).toHaveBeenCalledTimes(3);
  });

  it("cancels the output on setup failures without stopping capture tracks", async () => {
    mediabunnyState.output.start.mockRejectedValueOnce(new Error("start failed"));
    const capture = createFakeCapture();

    await expect(createWebCodecsRecording(capture, {})).rejects.toThrow("start failed");

    expect(mediabunnyState.output.cancel).toHaveBeenCalled();
    expect(capture.videoTrack.stop).not.toHaveBeenCalled();
    expect(capture.release).not.toHaveBeenCalled();
  });
});
