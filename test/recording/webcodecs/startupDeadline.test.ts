// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createWebCodecsRecording } from "@src/recording/webcodecs/createWebCodecsRecording";
import { START_TIMEOUT_MS } from "@src/recording/timeouts";
import { createFakeCapture, encoderPlanMocks, mediabunnyState } from "./helpers/webcodecsFixture";
import { resetWebCodecsFixture } from "./helpers/webcodecsFixture";

vi.mock("@src/encoding", async () => (await import("./helpers/webcodecsFixture")).encoderPlanMocks);
vi.mock(
  "mediabunny",
  async () => (await import("./helpers/fakeMediabunnyModule")).fakeMediabunnyModule,
);

describe("WebCodecs shared startup deadline", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetWebCodecsFixture();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("bounds probing plus output start within one startup budget", async () => {
    encoderPlanMocks.pickEncoderPlan.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          setTimeout(
            () => resolve({ container: "webm", videoCodec: "vp9", audioCodec: null }),
            6_000,
          );
        }),
    );
    mediabunnyState.output.start.mockReturnValue(new Promise<void>(() => {}));
    mediabunnyState.output.cancel.mockReturnValue(new Promise<void>(() => {}));

    const attempt = createWebCodecsRecording(createFakeCapture(), {});
    const rejection = expect(attempt).rejects.toThrow("Timed out starting WebCodecs output");
    await vi.advanceTimersByTimeAsync(6_000);
    await vi.advanceTimersByTimeAsync(START_TIMEOUT_MS - 6_000 + 1);
    await rejection;
  });

  it("subtracts synchronous output setup from the startup budget", async () => {
    vi.setSystemTime(0);
    mediabunnyState.onVideoSourceCreated = () => vi.setSystemTime(6_000);
    mediabunnyState.output.start.mockReturnValue(new Promise<void>(() => {}));
    mediabunnyState.output.cancel.mockReturnValue(new Promise<void>(() => {}));

    const attempt = createWebCodecsRecording(createFakeCapture(), {});
    const rejection = expect(attempt).rejects.toThrow("Timed out starting WebCodecs output");
    await vi.advanceTimersByTimeAsync(4_001);
    await rejection;
  });
});
