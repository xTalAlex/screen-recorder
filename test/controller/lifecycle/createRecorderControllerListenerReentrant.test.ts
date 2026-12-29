// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { createRecordingResult } from "../helpers/recordingResultFixture";
import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController reentrant subscribers", () => {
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

  it("allows restarting from a stop snapshot listener after the session returns idle", async () => {
    await controller.start();
    let restart: Promise<boolean> | null = null;
    const statuses: string[] = [];
    controller.subscribe(() => {
      const { status } = controller.getSnapshot();
      statuses.push(status);
      if (status === "stopped") {
        restart = controller.start();
      }
    });
    const callbacks = harness.getCallbacks();
    callbacks.onStateChange?.("ending");
    callbacks.onStopped(createRecordingResult());

    expect(statuses).not.toContain("stopped");
    callbacks.onStateChange?.("idle");

    expect(restart).not.toBeNull();
    await expect(restart).resolves.toBe(true);
    expect(controller.getSnapshot()).toMatchObject({
      status: "recording",
      result: null,
      error: null,
    });
    expect(harness.session.start).toHaveBeenCalledTimes(2);
  });
});
