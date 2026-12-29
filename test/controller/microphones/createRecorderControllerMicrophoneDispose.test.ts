// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";
import type { MicrophoneDevice } from "@src/capture/microphones";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));
const supportMocks = vi.hoisted(() => ({ isRecordingSupported: vi.fn() }));
const microphoneMocks = vi.hoisted(() => ({ listMicrophones: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);
vi.mock("@src/support/capabilities", () => supportMocks);
vi.mock("@src/capture/microphones/listMicrophones", () => microphoneMocks);

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe("createRecorderController microphone dispose", () => {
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

  it("does not emit or update state after dispose", async () => {
    const pending = createDeferred<MicrophoneDevice[]>();
    microphoneMocks.listMicrophones.mockReturnValueOnce(pending.promise);
    const loading = controller.loadMicrophones();
    controller.dispose();
    const listener = vi.fn();
    controller.subscribe(listener);

    pending.resolve([{ deviceId: "mic-1", groupId: "g1", label: "Late" }]);
    await loading;

    expect(listener).not.toHaveBeenCalled();
    expect(controller.getSnapshot()).toMatchObject({
      status: "disposed",
      microphones: [],
      microphonesLoading: false,
    });
  });
});
