// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";
import { toRecorderError } from "@src/errors";

import { createRecordingResult } from "../helpers/recordingResultFixture";
import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController callbacks", () => {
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

  it("notifies onStopped after a recording stops", async () => {
    const onStopped = vi.fn();
    controller.dispose();
    controller = createRecorderController({ onStopped });
    await controller.start();
    harness.getCallbacks().onStateChange?.("ending");
    const result = createRecordingResult();

    harness.getCallbacks().onStopped(result);
    expect(onStopped).not.toHaveBeenCalled();
    harness.getCallbacks().onStateChange?.("idle");

    expect(onStopped).toHaveBeenCalledWith(result);
  });

  it("notifies onError with controller-level errors", async () => {
    const onError = vi.fn();
    controller.dispose();
    controller = createRecorderController({ onError });
    await controller.start();
    harness.getCallbacks().onStateChange?.("ending");
    const error = toRecorderError(new Error("Encoder failed"));

    harness.getCallbacks().onError(error);
    expect(onError).not.toHaveBeenCalled();
    harness.getCallbacks().onStateChange?.("idle");

    expect(onError).toHaveBeenCalledWith(error);
    expect(controller.getSnapshot().error).not.toBe(error);
    expect(controller.getSnapshot().error).toEqual(error);
    expect(Object.isFrozen(error)).toBe(false);
  });

  it("notifies onError when loading microphones fails", async () => {
    controller.dispose();
    const onError = vi.fn();
    const failure = new Error("Microphone failure");
    controller = createRecorderController({
      onError,
      listMicrophones: vi.fn().mockRejectedValueOnce(failure),
    });

    const rejection = await controller.loadMicrophones().catch((caught) => caught);

    expect(rejection).toMatchObject({ message: "Microphone failure", cause: failure });
    expect(controller.getSnapshot().microphonesError).toEqual(rejection);
    expect(onError).toHaveBeenCalledWith(rejection);
  });
});
