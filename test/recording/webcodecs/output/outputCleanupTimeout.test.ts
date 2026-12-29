// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createWebCodecsRecording } from "@src/recording/webcodecs/createWebCodecsRecording";
import { STOP_TIMEOUT_MS } from "@src/recording/timeouts";
import { createFakeCapture, mediabunnyState } from "../helpers/webcodecsFixture";
import { resetWebCodecsFixture } from "../helpers/webcodecsFixture";

vi.mock(
  "@src/encoding",
  async () => (await import("../helpers/webcodecsFixture")).encoderPlanMocks,
);
vi.mock(
  "mediabunny",
  async () => (await import("../helpers/fakeMediabunnyModule")).fakeMediabunnyModule,
);

describe("WebCodecs startup cleanup timeout", () => {
  beforeEach(resetWebCodecsFixture);

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("bounds a hanging output cancel so start failure can fall back", async () => {
    vi.useFakeTimers();
    mediabunnyState.output.start.mockRejectedValueOnce(new Error("start failed"));
    mediabunnyState.output.cancel.mockReturnValue(new Promise<void>(() => {}));

    const attempt = createWebCodecsRecording(createFakeCapture(), {});
    const rejection = expect(attempt).rejects.toThrow("start failed");
    await vi.advanceTimersByTimeAsync(STOP_TIMEOUT_MS);
    await rejection;

    expect(mediabunnyState.videoSource.close).toHaveBeenCalled();
  });
});
