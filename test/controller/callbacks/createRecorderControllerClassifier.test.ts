// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";
import { toRecorderError } from "@src/errors";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController custom error classification", () => {
  let harness: SessionHarness;
  let controller: RecorderController;

  beforeEach(() => {
    harness = createSessionHarness();
    sessionMocks.createRecorderSession.mockImplementation(harness.create);
    controller = createRecorderController();
  });

  afterEach(() => {
    controller.dispose();
    vi.clearAllMocks();
  });

  it("uses custom classifiers for start failures", async () => {
    controller.dispose();
    const onError = vi.fn();
    const classifyError = vi.fn(() => "unsupported" as const);
    controller = createRecorderController({ classifyError, onError });
    const error = new Error("Odd failure");
    harness.session.start.mockRejectedValueOnce(error);

    const rejection = await controller.start().catch((caught) => caught);

    expect(rejection).toMatchObject({
      code: "unsupported",
      message: "Odd failure",
      cause: error,
    });
    expect(classifyError).toHaveBeenCalledWith(error);
    expect(controller.getSnapshot().error).toEqual(rejection);
    expect(onError).toHaveBeenCalledWith(rejection);
  });

  it("reclassifies session-normalized errors from their original cause", async () => {
    controller.dispose();
    const onError = vi.fn();
    controller = createRecorderController({
      classifyError: (error) =>
        error instanceof Error && error.message === "Odd" ? "cancelled" : "recording-failed",
      onError,
    });
    await controller.start();
    harness.getCallbacks().onStateChange?.("ending");
    const cause = new Error("Odd");
    const normalized = toRecorderError(new Error("Other"));
    normalized.cause = cause;

    harness.getCallbacks().onError(normalized);
    harness.getCallbacks().onStateChange?.("idle");

    expect(controller.getSnapshot().error).toMatchObject({
      code: "cancelled",
      message: "Other",
      cause,
    });
    expect(onError).toHaveBeenCalledWith(controller.getSnapshot().error);
  });
});
