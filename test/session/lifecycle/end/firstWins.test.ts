// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createDeferred } from "../helpers/deferred";
import { createRecordingResult } from "../helpers/recordingResultFixture";
import { installSessionHarness } from "../helpers/sessionHarness";
import { pipelineMocks } from "../helpers/sessionMocks";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session first-wins finalization", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetAllMocks();
  });

  it("keeps the stop outcome when an encoder error arrives during stop", async () => {
    const stop = createDeferred<ReturnType<typeof createRecordingResult>>();
    harness.stopMock.mockReturnValueOnce(stop.promise);
    await harness.session.start();
    const options =
      pipelineMocks.startRecorder.mock.calls[
        pipelineMocks.startRecorder.mock.calls.length - 1
      ]?.[1];

    const stopping = harness.session.stop();
    options.onError(new Error("late encoder failure"));
    await Promise.resolve();
    stop.resolve(createRecordingResult());
    await stopping;

    expect(harness.onStopped).toHaveBeenCalledTimes(1);
    expect(harness.onError).not.toHaveBeenCalled();
  });

  it("keeps the failure outcome when stop arrives during cancellation", async () => {
    const cancel = createDeferred<void>();
    harness.cancelMock.mockReturnValueOnce(cancel.promise);
    await harness.session.start();
    const options =
      pipelineMocks.startRecorder.mock.calls[
        pipelineMocks.startRecorder.mock.calls.length - 1
      ]?.[1];

    options.onError(new Error("encoder failure"));
    await vi.waitFor(() => expect(harness.cancelMock).toHaveBeenCalledTimes(1));
    const stopping = harness.session.stop();
    cancel.resolve();
    await stopping;
    await vi.waitFor(() => expect(harness.onError).toHaveBeenCalledTimes(1));

    expect(harness.onStopped).not.toHaveBeenCalled();
  });
});
