// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));
const supportMocks = vi.hoisted(() => ({ isRecordingSupported: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);
vi.mock("@src/support/capabilities", () => supportMocks);

describe("createRecorderController browser support", () => {
  let harness: SessionHarness;
  let controller: RecorderController;

  beforeEach(() => {
    harness = createSessionHarness();
    sessionMocks.createRecorderSession.mockImplementation(harness.create);
    supportMocks.isRecordingSupported.mockReturnValue(true);
    controller = createRecorderController();
  });

  afterEach(() => {
    controller.dispose();
    vi.clearAllMocks();
  });

  it("refreshes support and notifies subscribers only on changes", () => {
    const listener = vi.fn();
    const unsubscribe = controller.subscribe(listener);

    expect(controller.checkBrowserSupport()).toBe(true);
    expect(controller.getSnapshot().recordingSupported).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    controller.checkBrowserSupport();
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    supportMocks.isRecordingSupported.mockReturnValue(false);
    expect(controller.checkBrowserSupport()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("does not refresh or notify after dispose", () => {
    controller.dispose();
    const listener = vi.fn();
    controller.subscribe(listener);

    expect(controller.checkBrowserSupport()).toBeNull();
    expect(supportMocks.isRecordingSupported).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
  });
});
