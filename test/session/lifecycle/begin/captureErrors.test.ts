// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { captureMocks } from "../helpers/sessionMocks";

vi.mock("../../../../src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("../../../../src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session capture errors", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    harness = installSessionHarness();
    captureMocks.isCaptureCancelled.mockImplementation(
      (error: unknown) =>
        (error as { name?: string } | null)?.name === "NotAllowedError",
    );
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("returns false when the share picker is cancelled", async () => {
    const cancelError = new Error("cancelled");
    cancelError.name = "NotAllowedError";
    captureMocks.captureScreen.mockRejectedValueOnce(cancelError);

    const started = await harness.session.start();

    expect(started).toBe(false);
    expect(harness.onError).not.toHaveBeenCalled();
  });

  it("rethrows capture failures that are not cancellations", async () => {
    captureMocks.captureScreen.mockRejectedValueOnce(new Error("boom"));

    await expect(harness.session.start()).rejects.toThrow("boom");
    expect(harness.onError).not.toHaveBeenCalled();
  });
});
