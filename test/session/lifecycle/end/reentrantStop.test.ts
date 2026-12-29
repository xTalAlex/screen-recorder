// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createDeferred } from "../helpers/deferred";
import { createRecordingResult } from "../helpers/recordingResultFixture";
import { installSessionHarness } from "../helpers/sessionHarness";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session reentrant stop", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    vi.useFakeTimers();
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("awaits the shared finalization from an ending callback", async () => {
    const stop = createDeferred<ReturnType<typeof createRecordingResult>>();
    harness.stopMock.mockReturnValueOnce(stop.promise);
    await harness.session.start();
    const reentrantCalls: Promise<void>[] = [];
    harness.onStateChange.mockImplementation((status) => {
      if (status === "ending") reentrantCalls.push(harness.session.stop());
    });

    const stopping = harness.session.stop();
    const reentrant = reentrantCalls[0] as Promise<void>;
    expect(harness.stopMock).toHaveBeenCalledTimes(1);
    let reentrantDone = false;
    void reentrant.then(() => {
      reentrantDone = true;
    });
    await Promise.resolve();
    expect(reentrantDone).toBe(false);

    stop.resolve(createRecordingResult());
    await Promise.all([stopping, reentrant]);

    expect(reentrantDone).toBe(true);
    expect(harness.onStopped).toHaveBeenCalledTimes(1);
    expect(harness.onError).not.toHaveBeenCalled();
    expect(harness.session.getStatus()).toBe("idle");
  });
});
