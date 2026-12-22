// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ScreenCapture } from "../src/capture";
import { AUTO_STOP_SIZE_RATIO, DEFAULT_SIZE_BUDGET_BYTES } from "../src/settings";
import { createWebCodecsRecording } from "../src/webCodecsRecorder";

import { cleanupAfterEach } from "./helpers";

const encoderPlanMocks = vi.hoisted(() => ({
  getScaledVideoSize: vi.fn(),
  pickEncoderPlan: vi.fn(),
}));

const mediabunnyMocks = vi.hoisted(() => {
  const state = {
    buffer: new ArrayBuffer(8) as ArrayBuffer | null,
    videoConfig: null as Record<string, unknown> | null,
    output: {
      addVideoTrack: vi.fn(),
      addAudioTrack: vi.fn(),
      start: vi.fn(),
      finalize: vi.fn(),
      getMimeType: vi.fn(),
      cancel: vi.fn(),
    },
    videoSource: {
      close: vi.fn(),
      errorPromise: Promise.resolve(),
    },
    audioSource: {
      close: vi.fn(),
      errorPromise: Promise.resolve(),
    },
  };
  const FakeBufferTarget = vi.fn(function FakeBufferTarget() {
    return {
      get buffer() {
        return state.buffer;
      },
    };
  });
  const FakeOutput = vi.fn(function FakeOutput() {
    return state.output;
  });
  const FakeFormat = vi.fn(function FakeFormat() {
    return {};
  });
  const FakeVideoSource = vi.fn(function FakeVideoSource(
    _track: unknown,
    config: Record<string, unknown>,
  ) {
    state.videoConfig = config;
    return state.videoSource;
  });
  const FakeAudioSource = vi.fn(function FakeAudioSource() {
    return state.audioSource;
  });
  const FakeQuality = vi.fn(function FakeQuality() {
    return {};
  });
  return {
    state,
    FakeBufferTarget,
    FakeOutput,
    FakeFormat,
    FakeVideoSource,
    FakeAudioSource,
    FakeQuality,
  };
});

vi.mock("../src/encoderPlan", () => encoderPlanMocks);
vi.mock("mediabunny", () => ({
  BufferTarget: mediabunnyMocks.FakeBufferTarget,
  Output: mediabunnyMocks.FakeOutput,
  WebMOutputFormat: mediabunnyMocks.FakeFormat,
  Mp4OutputFormat: mediabunnyMocks.FakeFormat,
  MediaStreamVideoTrackSource: mediabunnyMocks.FakeVideoSource,
  MediaStreamAudioTrackSource: mediabunnyMocks.FakeAudioSource,
  Quality: mediabunnyMocks.FakeQuality,
}));

cleanupAfterEach();

function createFakeCapture(): ScreenCapture {
  return {
    videoTrack: { stop: vi.fn() } as unknown as MediaStreamTrack,
    audioTrack: null,
    release: vi.fn(),
  } as unknown as ScreenCapture;
}

describe("createWebCodecsRecording", () => {
  beforeEach(() => {
    mediabunnyMocks.state.buffer = new ArrayBuffer(8);
    mediabunnyMocks.state.videoConfig = null;
    mediabunnyMocks.state.output.start.mockResolvedValue(undefined);
    mediabunnyMocks.state.output.finalize.mockResolvedValue(undefined);
    mediabunnyMocks.state.output.getMimeType.mockResolvedValue("video/webm");
    mediabunnyMocks.state.output.cancel.mockResolvedValue(undefined);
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
    expect(mediabunnyMocks.FakeOutput).not.toHaveBeenCalled();
  });

  it("stops and returns the encoded blob", async () => {
    const capture = createFakeCapture();
    const recording = await createWebCodecsRecording(capture, {});

    const result = await recording?.stop();

    expect(recording?.mode).toBe("webcodecs");
    expect(result?.mimeType).toBe("video/webm");
    expect(result?.blob.size).toBe(8);
    expect(mediabunnyMocks.state.videoSource.close).toHaveBeenCalled();
    expect(mediabunnyMocks.state.output.finalize).toHaveBeenCalled();
    expect(capture.release).not.toHaveBeenCalled();
  });

  it("rejects when no encoded data is produced", async () => {
    mediabunnyMocks.state.buffer = null;
    const recording = await createWebCodecsRecording(createFakeCapture(), {});

    await expect(recording?.stop()).rejects.toThrow(
      "Screen recording produced no data",
    );
  });

  it("guards stop after cancel and makes cancel idempotent", async () => {
    const recording = await createWebCodecsRecording(createFakeCapture(), {});

    await recording?.cancel();
    await recording?.cancel();

    expect(mediabunnyMocks.state.videoSource.close).toHaveBeenCalledTimes(1);
    expect(mediabunnyMocks.state.output.cancel).toHaveBeenCalledTimes(1);
    await expect(recording?.stop()).rejects.toThrow(
      "Screen recording was cancelled",
    );
  });

  it("cancels the output on setup failures without stopping capture tracks", async () => {
    mediabunnyMocks.state.output.start.mockRejectedValueOnce(
      new Error("start failed"),
    );
    const capture = createFakeCapture();

    await expect(createWebCodecsRecording(capture, {})).rejects.toThrow(
      "start failed",
    );

    expect(mediabunnyMocks.state.output.cancel).toHaveBeenCalled();
    expect(capture.videoTrack.stop).not.toHaveBeenCalled();
    expect(capture.release).not.toHaveBeenCalled();
  });

  it("notifies the size limit only once", async () => {
    const onSizeLimit = vi.fn();
    await createWebCodecsRecording(createFakeCapture(), { onSizeLimit });
    const autoStopBytes = Math.round(
      DEFAULT_SIZE_BUDGET_BYTES * AUTO_STOP_SIZE_RATIO,
    );
    const onEncodedPacket = mediabunnyMocks.state.videoConfig
      ?.onEncodedPacket as (packet: { byteLength: number }) => void;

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
    const onEncodedPacket = mediabunnyMocks.state.videoConfig
      ?.onEncodedPacket as (packet: { byteLength: number }) => void;

    onEncodedPacket({ byteLength: 900_000 });
    onEncodedPacket({ byteLength: 100_000 });

    expect(onSizeLimit).toHaveBeenCalledTimes(1);
  });
});
