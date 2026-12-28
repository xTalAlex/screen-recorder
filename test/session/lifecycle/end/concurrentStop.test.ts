// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createDeferred } from "../helpers/deferred";
import { createRecordingResult } from "../helpers/recordingResultFixture";
import { installSessionHarness } from "../helpers/sessionHarness";
import { pipelineMocks } from "../helpers/sessionMocks";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session concurrent stop", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    vi.useFakeTimers();
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.resetAllMocks();
  });

  it("waits for one shared finalization across concurrent stops", async () => {
    const stop = createDeferred<ReturnType<typeof createRecordingResult>>();
    harness.stopMock.mockReturnValueOnce(stop.promise);
    await harness.session.start();

    const events: string[] = [];
    harness.onStopped.mockImplementation(() => events.push("onStopped"));
    const first = harness.session.stop().then(() => events.push("first"));
    const second = harness.session.stop().then(() => events.push("second"));

    expect(harness.stopMock).toHaveBeenCalledTimes(1);
    expect(events).toEqual([]);

    stop.resolve(createRecordingResult());
    await Promise.all([first, second]);

    expect(events[0]).toBe("onStopped");
    expect(events).toHaveLength(3);
    expect(harness.onStopped).toHaveBeenCalledTimes(1);
    await expect(harness.session.start()).resolves.toBe(true);
    expect(pipelineMocks.startRecorder).toHaveBeenCalledTimes(2);
  });

  it("awaits a failed shared finalization before resolving concurrent stops", async () => {
    const stop = createDeferred<ReturnType<typeof createRecordingResult>>();
    const stopError = new Error("stop failed");
    harness.stopMock.mockReturnValueOnce(stop.promise);
    await harness.session.start();

    const events: string[] = [];
    harness.onError.mockImplementation(() => events.push("onError"));
    const first = harness.session.stop().then(() => events.push("first"));
    const second = harness.session.stop().then(() => events.push("second"));

    stop.reject(stopError);
    await Promise.all([first, second]);

    expect(events[0]).toBe("onError");
    expect(events).toHaveLength(3);
    expect(harness.stopMock).toHaveBeenCalledTimes(1);
    expect(harness.onError).toHaveBeenCalledTimes(1);
    expect(harness.onStopped).not.toHaveBeenCalled();
  });
});
