// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { captureMocks, pipelineMocks } from "../helpers/sessionMocks";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session start", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    vi.useFakeTimers();
    harness = installSessionHarness({
      maxDurationMs: 500,
      sizeBudgetBytes: 1_000_000,
      frameRateFps: 24,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("starts capture with custom settings and applies microphone mute", async () => {
    const started = await harness.session.start({
      microphoneDeviceId: "mic-1",
      microphoneMuted: true,
    });

    expect(started).toBe(true);
    expect(captureMocks.captureScreen).toHaveBeenCalledWith({
      microphoneDeviceId: "mic-1",
      audioGain: 0.7,
      audioOutputStereo: true,
      frameRateFps: 24,
      maxVideoWidth: 1280,
      maxVideoHeight: 720,
    });
    expect(pipelineMocks.startRecorder).toHaveBeenCalledWith(
      harness.fakeCapture.capture,
      expect.objectContaining({
        settings: expect.objectContaining({
          maxDurationMs: 500,
          sizeBudgetBytes: 1_000_000,
          frameRateFps: 24,
        }),
        onError: expect.any(Function),
        onSizeLimit: expect.any(Function),
      }),
    );
    expect(harness.fakeCapture.micTrack.enabled).toBe(false);
    harness.session.setMicrophoneMuted(false);
    expect(harness.fakeCapture.micTrack.enabled).toBe(true);
    harness.session.dispose();
  });
});
