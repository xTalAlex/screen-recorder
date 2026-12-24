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

describe("createRecorderController start options", () => {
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

  it("applies controller defaults and lets per-start options override them", async () => {
    controller.dispose();
    const defaultMicrophoneError = vi.fn();
    const startMicrophoneError = vi.fn();
    controller = createRecorderController({
      requireMicrophone: true,
      onMicrophoneError: defaultMicrophoneError,
    });

    await controller.start({
      microphoneDeviceId: "mic-9",
      microphoneMuted: true,
      requireMicrophone: false,
      onMicrophoneError: startMicrophoneError,
    });

    expect(harness.session.start).toHaveBeenCalledWith({
      microphoneDeviceId: "mic-9",
      microphoneMuted: true,
      requireMicrophone: false,
      onMicrophoneError: startMicrophoneError,
    });
    expect(controller.getSnapshot()).toMatchObject({
      selectedMicrophoneId: "mic-9",
      microphoneMuted: true,
    });
  });

  it("applies controller defaults when start has no overrides", async () => {
    controller.dispose();
    const onMicrophoneError = vi.fn();
    controller = createRecorderController({ requireMicrophone: true, onMicrophoneError });

    await controller.start();

    expect(harness.session.start).toHaveBeenCalledWith({
      microphoneDeviceId: undefined,
      microphoneMuted: false,
      requireMicrophone: true,
      onMicrophoneError,
    });
  });

  it("uses initial microphone preferences", async () => {
    controller.dispose();
    controller = createRecorderController({
      selectedMicrophoneId: "mic-initial",
      microphoneMuted: true,
    });
    expect(controller.getSnapshot()).toMatchObject({
      selectedMicrophoneId: "mic-initial",
      microphoneMuted: true,
    });

    await controller.start();
    expect(harness.session.start).toHaveBeenCalledWith({
      microphoneDeviceId: "mic-initial",
      microphoneMuted: true,
    });
  });
});
