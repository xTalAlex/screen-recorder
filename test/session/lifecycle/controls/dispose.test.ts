// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";

vi.mock("../../../../src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("../../../../src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session dispose", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("disposes active recordings and releases capture", async () => {
    await harness.session.start();

    harness.session.dispose();

    expect(harness.cancelMock).toHaveBeenCalledTimes(1);
    expect(harness.fakeCapture.capture.release).toHaveBeenCalledTimes(1);
    expect(harness.onStopped).not.toHaveBeenCalled();
  });
});
