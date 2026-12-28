// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createWebCodecsRecording } from "@src/recording/webcodecs/createWebCodecsRecording";
import { fakeMediabunnyModule } from "../helpers/fakeMediabunnyModule";
import { createFakeCapture, encoderPlanMocks, mediabunnyState } from "../helpers/webcodecsFixture";
import { resetWebCodecsFixture } from "../helpers/webcodecsFixture";

vi.mock(
  "@src/encoding",
  async () => (await import("../helpers/webcodecsFixture")).encoderPlanMocks,
);
vi.mock(
  "mediabunny",
  async () => (await import("../helpers/fakeMediabunnyModule")).fakeMediabunnyModule,
);

describe("WebCodecs output startup cleanup", () => {
  beforeEach(resetWebCodecsFixture);

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("closes the video source when the audio source constructor throws", async () => {
    encoderPlanMocks.pickEncoderPlan.mockResolvedValue({
      container: "webm",
      videoCodec: "vp9",
      audioCodec: "opus",
    });
    fakeMediabunnyModule.MediaStreamAudioTrackSource.mockImplementationOnce(() => {
      throw new Error("audio source failed");
    });
    const capture = createFakeCapture();
    capture.audioTrack = { kind: "audio", readyState: "live" } as MediaStreamTrack;

    await expect(createWebCodecsRecording(capture, {})).rejects.toThrow("audio source failed");
    expect(mediabunnyState.videoSource.close).toHaveBeenCalled();
    expect(mediabunnyState.output.cancel).toHaveBeenCalled();
  });

  it("closes sources and cancels output when adding a track fails", async () => {
    mediabunnyState.output.addVideoTrack.mockImplementationOnce(() => {
      throw new Error("add track failed");
    });

    await expect(createWebCodecsRecording(createFakeCapture(), {})).rejects.toThrow(
      "add track failed",
    );
    expect(mediabunnyState.videoSource.close).toHaveBeenCalled();
    expect(mediabunnyState.output.cancel).toHaveBeenCalled();
  });

  it("closes sources and cancels output when start fails", async () => {
    mediabunnyState.output.start.mockRejectedValueOnce(new Error("start failed"));

    await expect(createWebCodecsRecording(createFakeCapture(), {})).rejects.toThrow("start failed");
    expect(mediabunnyState.videoSource.close).toHaveBeenCalled();
    expect(mediabunnyState.output.cancel).toHaveBeenCalled();
  });

  it("does not notify onError when an encoder error is caught at start", async () => {
    mediabunnyState.videoSource.errorPromise = Promise.reject(new Error("encoder failed"));
    const onError = vi.fn();

    await expect(createWebCodecsRecording(createFakeCapture(), { onError })).rejects.toThrow(
      "encoder failed",
    );
    expect(onError).not.toHaveBeenCalled();
    expect(mediabunnyState.output.cancel).toHaveBeenCalled();
  });

  it("continues cleanup when closing a source throws", async () => {
    const capture = createFakeCapture();
    capture.audioTrack = { kind: "audio", readyState: "live" } as MediaStreamTrack;
    encoderPlanMocks.pickEncoderPlan.mockResolvedValue({
      container: "webm",
      videoCodec: "vp9",
      audioCodec: "opus",
    });
    mediabunnyState.videoSource.close.mockImplementationOnce(() => {
      throw new Error("close failed");
    });
    const recording = await createWebCodecsRecording(capture, {});

    await expect(recording?.stop()).resolves.toMatchObject({ mimeType: "video/webm" });
    expect(mediabunnyState.audioSource.close).toHaveBeenCalled();
    expect(mediabunnyState.output.finalize).toHaveBeenCalled();
  });
});
