// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { createRecordingResult } from "../helpers/recordingResultFixture";
import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController deferred completion disposal", () => {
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

  it("suppresses a pending completion callback when disposed", async () => {
    const onStopped = vi.fn();
    controller.dispose();
    controller = createRecorderController({ onStopped });
    await controller.start();
    const callbacks = harness.getCallbacks();
    callbacks.onStateChange?.("ending");
    callbacks.onStopped(createRecordingResult());

    controller.dispose();
    callbacks.onStateChange?.("idle");

    expect(onStopped).not.toHaveBeenCalled();
    expect(controller.getSnapshot().status).toBe("disposed");
  });
});
