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

describe("createRecorderController microphone errors", () => {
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

  it("rejects with a structured error and keeps the previous microphone list", async () => {
    microphoneMocks.listMicrophones.mockResolvedValueOnce([
      { deviceId: "mic-1", label: "USB Mic" },
    ]);
    await controller.loadMicrophones();

    const error = new Error("Permission denied");
    error.name = "NotAllowedError";
    microphoneMocks.listMicrophones.mockRejectedValueOnce(error);
    const rejection = await controller.loadMicrophones().catch((caught) => caught);

    expect(rejection).toMatchObject({
      code: "permission-denied",
      message: "Permission denied",
      cause: error,
    });
    expect(controller.getSnapshot()).toMatchObject({
      microphonesLoading: false,
      microphones: [{ deviceId: "mic-1", label: "USB Mic" }],
    });
    expect(controller.getSnapshot().microphonesError).toEqual(rejection);
  });

  it("ignores stale microphone responses from earlier requests", async () => {
    const first = createDeferred<MicrophoneDevice[]>();
    const second = createDeferred<MicrophoneDevice[]>();
    microphoneMocks.listMicrophones
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const firstLoad = controller.loadMicrophones();
    const secondLoad = controller.loadMicrophones();
    second.resolve([{ deviceId: "mic-2", groupId: "g2", label: "Second" }]);
    await secondLoad;
    first.resolve([{ deviceId: "mic-1", groupId: "g1", label: "First" }]);
    await firstLoad;

    expect(controller.getSnapshot()).toMatchObject({
      microphonesLoading: false,
      microphones: [{ deviceId: "mic-2", groupId: "g2", label: "Second" }],
    });
  });
});
