// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";
import { toRecorderError } from "@src/errors";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController failing classifier", () => {
  let harness: SessionHarness;
  let controller: RecorderController;

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    harness = createSessionHarness();
    sessionMocks.createRecorderSession.mockImplementation(harness.create);
    controller = createRecorderController();
  });

  afterEach(() => {
    controller.dispose();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("updates the snapshot and notifies onError after the classifier throws", () => {
    controller.dispose();
    const onError = vi.fn();
    controller = createRecorderController({
      onError,
      classifyError: () => {
        throw new Error("Classifier failed");
      },
    });
    const error = new Error("Encoder failed");

    harness.getCallbacks().onError(toRecorderError(error));
    harness.getCallbacks().onStateChange?.("idle");

    const snapshot = controller.getSnapshot();
    expect(snapshot.status).toBe("error");
    expect(snapshot.error).toMatchObject({
      code: "recording-failed",
      message: "Encoder failed",
      cause: error,
    });
    expect(onError).toHaveBeenCalledWith(snapshot.error);
  });
});
