// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";
import { toRecorderError } from "@src/errors";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController errors", () => {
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

  it("returns to idle when the user cancels capture", async () => {
    harness.session.start.mockResolvedValueOnce(false);
    await expect(controller.start()).resolves.toBe(false);
    expect(controller.getSnapshot()).toMatchObject({
      status: "idle",
      error: null,
      elapsedMs: 0,
    });
  });

  it("stores and rejects with a structured permission error", async () => {
    const error = new Error("Permission denied");
    error.name = "NotAllowedError";
    harness.session.start.mockRejectedValueOnce(error);

    const rejection = await controller.start().catch((caught) => caught);
    expect(rejection).toMatchObject({
      code: "permission-denied",
      message: "Permission denied",
      cause: error,
    });
    expect(controller.getSnapshot().status).toBe("error");
    expect(controller.getSnapshot().error).toEqual(rejection);
  });

  it("preserves a structured error rejected by the session", async () => {
    const error = toRecorderError(new Error("Permission denied"));
    harness.session.start.mockRejectedValueOnce(error);

    const rejection = await controller.start().catch((caught) => caught);

    expect(rejection).toBe(error);
    expect(controller.getSnapshot().error).toEqual(error);
  });

  it("maps recording errors and keeps the result empty", async () => {
    await controller.start();
    harness.getCallbacks().onStateChange?.("ending");
    const error = toRecorderError(new Error("Encoder failed"));
    harness.getCallbacks().onError(error);
    harness.getCallbacks().onStateChange?.("idle");
    expect(controller.getSnapshot()).toMatchObject({
      status: "error",
      result: null,
      previewUrl: null,
      error: { code: "recording-failed", message: "Encoder failed" },
    });
    expect(controller.getSnapshot().error).toEqual(error);
  });
});
