// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));
const supportMocks = vi.hoisted(() => ({ isRecordingSupported: vi.fn() }));
const microphoneMocks = vi.hoisted(() => ({ listMicrophones: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);
vi.mock("@src/support/capabilities", () => supportMocks);
vi.mock("@src/capture/microphones/listMicrophones", () => microphoneMocks);

describe("createRecorderController microphones", () => {
  let harness: SessionHarness;
  let controller: RecorderController;

  beforeEach(() => {
    harness = createSessionHarness();
    sessionMocks.createRecorderSession.mockImplementation(harness.create);
    controller = createRecorderController({
      defaultMicrophoneLabelPrefix: "Microfono",
    });
  });

  afterEach(() => {
    controller.dispose();
    vi.clearAllMocks();
  });

  it("loads microphones and exposes the loading flag", async () => {
    let resolveMicrophones: (devices: unknown[]) => void = () => {};
    microphoneMocks.listMicrophones.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMicrophones = resolve;
        }),
    );

    const pending = controller.loadMicrophones();
    expect(controller.getSnapshot().microphonesLoading).toBe(true);
    expect(microphoneMocks.listMicrophones).toHaveBeenCalledWith({
      defaultLabelPrefix: "Microfono",
    });

    resolveMicrophones([{ deviceId: "mic-1", label: "USB Mic" }]);
    await pending;
    expect(controller.getSnapshot()).toMatchObject({
      microphonesLoading: false,
      microphones: [{ deviceId: "mic-1", label: "USB Mic" }],
      microphonesError: null,
    });
  });

  it("uses an injected microphone loader", async () => {
    const listMicrophones = vi.fn().mockResolvedValue([{ deviceId: "mic-7", label: "Studio" }]);
    controller.dispose();
    controller = createRecorderController({
      defaultMicrophoneLabelPrefix: "Mic",
      listMicrophones,
    });

    await controller.loadMicrophones();

    expect(listMicrophones).toHaveBeenCalledWith({ defaultLabelPrefix: "Mic" });
    expect(controller.getSnapshot().microphones).toEqual([{ deviceId: "mic-7", label: "Studio" }]);
  });

  it("forwards explicit microphone listing options", async () => {
    microphoneMocks.listMicrophones.mockResolvedValueOnce([]);

    await controller.loadMicrophones({ requestPermission: true, defaultLabelPrefix: "Mic" });

    expect(microphoneMocks.listMicrophones).toHaveBeenCalledWith({
      defaultLabelPrefix: "Mic",
      requestPermission: true,
    });
  });

  it("passes selected microphone and mute state to the session", async () => {
    controller.setSelectedMicrophoneId("mic-2");
    controller.setMicrophoneMuted(true);
    expect(harness.session.setMicrophoneMuted).toHaveBeenCalledWith(true);

    await controller.start();
    expect(harness.session.start).toHaveBeenCalledWith({
      microphoneDeviceId: "mic-2",
      microphoneMuted: true,
    });
  });
});
