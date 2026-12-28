// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController stop", () => {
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

  it("waits when already stopping and observes the shared error state", async () => {
    await controller.start();
    let resolveStop!: () => void;
    const stopPromise = new Promise<void>((resolve) => {
      resolveStop = resolve;
    });
    harness.session.stop.mockReturnValueOnce(stopPromise);
    const callbacks = harness.getCallbacks();
    callbacks.onStateChange?.("ending");
    expect(controller.getSnapshot().status).toBe("stopping");

    let settled = false;
    const stopping = controller.stop().then(() => {
      settled = true;
    });

    expect(harness.session.stop).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(settled).toBe(false);

    callbacks.onError({ code: "recording-failed", message: "stop failed" });
    callbacks.onStateChange?.("idle");
    resolveStop();
    await stopping;

    expect(settled).toBe(true);
    expect(controller.getSnapshot().status).toBe("error");
  });
});
