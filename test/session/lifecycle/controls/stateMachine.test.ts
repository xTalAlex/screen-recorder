// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { captureMocks } from "../helpers/sessionMocks";
import { createDeferred } from "../helpers/stateHelpers";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session active state", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("rejects a second start while a session is active", async () => {
    await expect(harness.session.start()).resolves.toBe(true);
    await expect(harness.session.start()).rejects.toMatchObject({
      code: "recording-failed",
      message: "Recorder session is already active",
    });
    expect(captureMocks.captureScreen).toHaveBeenCalledTimes(1);
  });

  it("rejects concurrent starts while capture is pending", async () => {
    const pending = createDeferred<unknown>();
    captureMocks.captureScreen.mockReturnValueOnce(pending.promise);
    const first = harness.session.start();

    await expect(harness.session.start()).rejects.toMatchObject({
      code: "recording-failed",
      message: "Recorder session is already active",
    });
    pending.resolve(harness.fakeCapture.capture);
    await expect(first).resolves.toBe(true);
  });
});
