// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { markCaptureFailure } from "@src/errors";
import { installSessionHarness } from "../helpers/sessionHarness";
import { captureMocks } from "../helpers/sessionMocks";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session capture errors", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    harness = installSessionHarness();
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

  it("rejects a required microphone denial instead of cancelling", async () => {
    const denied = new Error("Microphone permission denied");
    denied.name = "NotAllowedError";
    captureMocks.captureScreen.mockRejectedValueOnce(markCaptureFailure(denied));

    const rejection = await harness.session.start().catch((caught) => caught);

    expect(rejection).toMatchObject({
      code: "permission-denied",
      message: "Microphone permission denied",
      cause: denied,
    });
    expect(harness.onError).not.toHaveBeenCalled();
  });

  it("rejects contradictory start options with RangeError before capture", async () => {
    const rejection = await harness.session
      .start({ microphone: false, requireMicrophone: true })
      .catch((caught) => caught);

    expect(rejection).toBeInstanceOf(RangeError);
    expect(captureMocks.captureScreen).not.toHaveBeenCalled();
    expect(harness.session.getStatus()).toBe("idle");
  });

  it("rejects capture failures with a structured RecorderError", async () => {
    const error = new Error("boom");
    error.name = "NotSupportedError";
    captureMocks.captureScreen.mockRejectedValueOnce(error);

    const rejection = await harness.session.start().catch((caught) => caught);

    expect(rejection).toMatchObject({
      code: "unsupported",
      message: "boom",
      cause: error,
    });
    expect(harness.onError).not.toHaveBeenCalled();
  });

  it("wraps a capture failure whose name getter throws", async () => {
    const error = {};
    Object.defineProperty(error, "name", {
      get() {
        throw new Error("name getter failed");
      },
    });
    captureMocks.captureScreen.mockRejectedValueOnce(error);

    const rejection = await harness.session.start().catch((caught) => caught);

    expect(rejection).toMatchObject({ code: "recording-failed", cause: error });
  });
});
