// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { pipelineMocks } from "../helpers/sessionMocks";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session automatic stops", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    vi.useFakeTimers();
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("stops when the size limit is reached", async () => {
    await harness.session.start();
    const options =
      pipelineMocks.startRecorder.mock.calls[
        pipelineMocks.startRecorder.mock.calls.length - 1
      ]?.[1];
    options.onSizeLimit();

    await vi.waitFor(() => expect(harness.stopMock).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(harness.onStopped).toHaveBeenCalledTimes(1));
    expect(harness.fakeCapture.capture.release).toHaveBeenCalledTimes(1);
  });

  it("stops when the shared screen track ends", async () => {
    await harness.session.start();
    harness.fakeCapture.emitEnded();

    await vi.waitFor(() => expect(harness.stopMock).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(harness.onStopped).toHaveBeenCalledTimes(1));
  });
});
