// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createWebCodecsRecording } from "@src/recording/webcodecs/createWebCodecsRecording";
import { STOP_TIMEOUT_MS } from "@src/recording/timeouts";
import { createFakeCapture, mediabunnyState } from "./helpers/webcodecsFixture";
import { resetWebCodecsFixture } from "./helpers/webcodecsFixture";

vi.mock("@src/encoding", async () => (await import("./helpers/webcodecsFixture")).encoderPlanMocks);
vi.mock(
  "mediabunny",
  async () => (await import("./helpers/fakeMediabunnyModule")).fakeMediabunnyModule,
);

describe("WebCodecs concurrent cancel during stop", () => {
  beforeEach(resetWebCodecsFixture);

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("waits for stop finalization and returns the recording", async () => {
    let finishFinalize!: () => void;
    mediabunnyState.output.finalize.mockReturnValue(
      new Promise<void>((resolve) => {
        finishFinalize = resolve;
      }),
    );
    const recording = await createWebCodecsRecording(createFakeCapture(), {});
    const stopping = recording?.stop();
    let cancelled = false;
    const cancelling = recording?.cancel().then(() => {
      cancelled = true;
    });

    await Promise.resolve();
    expect(cancelled).toBe(false);
    expect(mediabunnyState.output.cancel).not.toHaveBeenCalled();
    finishFinalize();
    await cancelling;

    await expect(stopping).resolves.toMatchObject({ mimeType: "video/webm" });
  });

  it("bounds stop and a concurrent cancel when finalize hangs", async () => {
    vi.useFakeTimers();
    mediabunnyState.output.finalize.mockReturnValue(new Promise<void>(() => {}));
    const recording = await createWebCodecsRecording(createFakeCapture(), {});

    const stopping = recording?.stop();
    const rejection = expect(stopping).rejects.toThrow("Timed out finalizing WebCodecs output");
    let cancelled = false;
    const cancelling = recording?.cancel().then(() => {
      cancelled = true;
    });

    await vi.advanceTimersByTimeAsync(STOP_TIMEOUT_MS);
    await rejection;
    await cancelling;

    expect(cancelled).toBe(true);
  });

  it("bounds output cancellation when cancel hangs", async () => {
    vi.useFakeTimers();
    mediabunnyState.output.cancel.mockReturnValue(new Promise<void>(() => {}));
    const recording = await createWebCodecsRecording(createFakeCapture(), {});
    let cancelled = false;
    const cancelling = recording?.cancel().then(() => {
      cancelled = true;
    });

    await vi.advanceTimersByTimeAsync(STOP_TIMEOUT_MS);
    await cancelling;

    expect(cancelled).toBe(true);
  });
});
