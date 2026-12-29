// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController", () => {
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

  it("exposes the initial state and stable snapshots", () => {
    const initial = controller.getSnapshot();

    expect(initial).toMatchObject({
      status: "idle",
      recordingSupported: null,
      elapsedMs: 0,
      microphones: [],
      microphonesLoading: false,
      microphonesError: null,
      result: null,
      previewUrl: null,
      error: null,
    });
    expect(controller.getSnapshot()).toBe(initial);
  });

  it("notifies subscribers and stops after unsubscribe", async () => {
    const listener = vi.fn();
    const unsubscribe = controller.subscribe(listener);

    await controller.start();
    expect(listener).toHaveBeenCalledTimes(2);

    const calls = listener.mock.calls.length;
    unsubscribe();
    await controller.stop();
    expect(listener).toHaveBeenCalledTimes(calls);
  });

  it("disposes the session, clears listeners and exposes a disposed state", () => {
    const listener = vi.fn();
    controller.subscribe(listener);
    controller.dispose();
    controller.dispose();
    void controller.start();

    expect(harness.session.dispose).toHaveBeenCalledTimes(1);
    expect(listener).not.toHaveBeenCalled();
    expect(harness.session.start).not.toHaveBeenCalled();
    expect(controller.getSnapshot()).toMatchObject({
      status: "disposed",
      elapsedMs: 0,
      result: null,
      previewUrl: null,
      error: null,
    });
  });

  it("ignores a pending start that resolves after dispose", async () => {
    let resolveStart: (started: boolean) => void = () => {};
    harness.session.start.mockReturnValueOnce(
      new Promise<boolean>((resolve) => {
        resolveStart = resolve;
      }),
    );

    const starting = controller.start();
    expect(controller.getSnapshot().status).toBe("requesting");
    controller.dispose();
    resolveStart(true);

    await expect(starting).resolves.toBe(false);
    expect(harness.session.dispose).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().status).toBe("disposed");
  });
});
