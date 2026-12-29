// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { pipelineMocks } from "../helpers/sessionMocks";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session reentrant recorder callbacks", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    vi.useFakeTimers();
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("auto-stops when the size limit fires during pause", async () => {
    await harness.session.start();
    const options =
      pipelineMocks.startRecorder.mock.calls[
        pipelineMocks.startRecorder.mock.calls.length - 1
      ]?.[1];
    harness.pauseMock.mockImplementation(() => options.onSizeLimit());

    expect(() => harness.session.pause()).not.toThrow();
    expect(harness.session.getStatus()).toBe("paused");
    await vi.waitFor(() => expect(harness.stopMock).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(harness.onStopped).toHaveBeenCalledTimes(1));
    expect(harness.onError).not.toHaveBeenCalled();
    expect(harness.session.getStatus()).toBe("idle");
  });
});
