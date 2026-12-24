// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { createRecordingResult } from "../helpers/recordingResultFixture";
import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController transitions", () => {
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

  it("maps ending and release transitions around stop", async () => {
    await controller.start();
    const result = createRecordingResult(3_000);
    harness.session.stop.mockImplementationOnce(async () => {
      const callbacks = harness.getCallbacks();
      callbacks.onStateChange?.("ending");
      expect(controller.getSnapshot().status).toBe("stopping");
      callbacks.onStopped(result);
      callbacks.onStateChange?.("idle");
    });

    await controller.stop();

    expect(harness.session.stop).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot()).toMatchObject({ status: "stopped", result });
  });

  it("cancels a pending start when stopped while requesting", async () => {
    let resolveStart: (started: boolean) => void = () => {};
    harness.session.start.mockReturnValueOnce(
      new Promise<boolean>((resolve) => {
        resolveStart = resolve;
      }),
    );
    harness.session.stop.mockImplementationOnce(async () => {
      harness.getCallbacks().onStateChange?.("idle");
      resolveStart(false);
    });

    const starting = controller.start();
    expect(controller.getSnapshot().status).toBe("requesting");

    await controller.stop();
    await expect(starting).resolves.toBe(false);
    expect(controller.getSnapshot().status).toBe("idle");
  });

  it("allows starting again from the error state", async () => {
    harness.session.start.mockRejectedValueOnce(new Error("Capture failed"));
    await expect(controller.start()).rejects.toMatchObject({
      code: "recording-failed",
      message: "Capture failed",
    });
    expect(controller.getSnapshot().status).toBe("error");

    await expect(controller.start()).resolves.toBe(true);
    expect(controller.getSnapshot().status).toBe("recording");
    expect(controller.getSnapshot().error).toBeNull();
  });
});
