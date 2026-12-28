// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { pipelineMocks } from "../helpers/sessionMocks";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session recorder errors", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    vi.useFakeTimers();
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("aborts and cancels when the recorder reports an error", async () => {
    await harness.session.start();
    const options =
      pipelineMocks.startRecorder.mock.calls[
        pipelineMocks.startRecorder.mock.calls.length - 1
      ]?.[1];
    const error = new Error("encoding failed");
    options.onError(error);

    await vi.waitFor(() =>
      expect(harness.onError).toHaveBeenCalledWith({
        code: "recording-failed",
        message: "encoding failed",
        cause: error,
      }),
    );
    expect(harness.cancelMock).toHaveBeenCalledTimes(1);
    expect(harness.fakeCapture.capture.release).toHaveBeenCalledTimes(1);
  });
});
