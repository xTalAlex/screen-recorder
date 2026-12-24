// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { createRecordingResult } from "../helpers/recordingResultFixture";
import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController lifecycle", () => {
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

  it("starts, pauses, resumes and reports elapsed time", async () => {
    const started = await controller.start();

    expect(started).toBe(true);
    expect(harness.session.start).toHaveBeenCalledWith({
      microphoneDeviceId: undefined,
      microphoneMuted: false,
    });
    expect(controller.getSnapshot().status).toBe("recording");

    harness.session.pause.mockImplementation(() => {
      harness.getCallbacks().onStateChange?.("paused");
    });
    harness.session.resume.mockImplementation(() => {
      harness.getCallbacks().onStateChange?.("recording");
    });
    controller.togglePause();
    expect(harness.session.pause).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().status).toBe("paused");

    controller.togglePause();
    expect(harness.session.resume).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().status).toBe("recording");

    harness.getCallbacks().onElapsed(1_200);
    expect(controller.getSnapshot().elapsedMs).toBe(1_200);
  });

  it("keeps stopped status when the session returns to idle", async () => {
    await controller.start();
    harness.getCallbacks().onStateChange?.("ending");
    expect(controller.getSnapshot().status).toBe("stopping");

    const result = createRecordingResult(5_000);
    harness.getCallbacks().onStopped(result);
    harness.getCallbacks().onStateChange?.("idle");

    expect(controller.getSnapshot()).toMatchObject({
      status: "stopped",
      elapsedMs: 5_000,
      result,
      previewUrl: null,
    });

    controller.discard();
    expect(controller.getSnapshot()).toMatchObject({
      status: "idle",
      elapsedMs: 0,
      result: null,
    });
  });

  it("ignores discard while a recording is active", async () => {
    await controller.start();
    harness.getCallbacks().onElapsed(500);

    controller.discard();

    expect(controller.getSnapshot()).toMatchObject({
      status: "recording",
      elapsedMs: 500,
    });
  });
});
