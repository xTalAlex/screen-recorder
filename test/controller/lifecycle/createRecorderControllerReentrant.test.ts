// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";
import { toRecorderError } from "@src/errors";

import { stubObjectUrls } from "../helpers/objectUrlStubs";
import { createRecordingResult } from "../helpers/recordingResultFixture";
import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController reentrant completion callbacks", () => {
  let harness: SessionHarness;
  let controller: RecorderController;
  let restart: Promise<boolean> | null;

  beforeEach(() => {
    stubObjectUrls();
    harness = createSessionHarness();
    sessionMocks.createRecorderSession.mockImplementation(harness.create);
    controller = createRecorderController();
    restart = null;
  });

  afterEach(() => {
    controller.dispose();
    vi.clearAllMocks();
  });

  it("allows restarting from onStopped after the session returns idle", async () => {
    controller.dispose();
    controller = createRecorderController({
      preview: true,
      onStopped: () => {
        restart = controller.start();
      },
    });
    await controller.start();
    const callbacks = harness.getCallbacks();
    callbacks.onStateChange?.("ending");
    callbacks.onStopped(createRecordingResult());

    expect(restart).toBeNull();
    expect(controller.getSnapshot().previewUrl).toBe("blob:preview");
    callbacks.onStateChange?.("idle");

    expect(restart).not.toBeNull();
    await expect(restart).resolves.toBe(true);
    expect(controller.getSnapshot()).toMatchObject({
      status: "recording",
      result: null,
      previewUrl: null,
    });
  });

  it("allows restarting from onError after the session returns idle", async () => {
    controller.dispose();
    controller = createRecorderController({
      onError: () => {
        restart = controller.start();
      },
    });
    await controller.start();
    const callbacks = harness.getCallbacks();
    callbacks.onStateChange?.("ending");
    callbacks.onError(toRecorderError(new Error("Stop failed")));

    expect(restart).toBeNull();
    callbacks.onStateChange?.("idle");

    await expect(restart).resolves.toBe(true);
    expect(controller.getSnapshot()).toMatchObject({
      status: "recording",
      error: null,
    });
  });
});
