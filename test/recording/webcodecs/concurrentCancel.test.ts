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

describe("WebCodecs concurrent cancel during stop", () => {
  beforeEach(resetWebCodecsFixture);

  afterEach(() => {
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
});
