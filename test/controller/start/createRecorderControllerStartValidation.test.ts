// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController start validation", () => {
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

  it("forwards microphoneConstraints with other start options", async () => {
    const constraints: MediaTrackConstraints = { sampleRate: 48_000 };

    await controller.start({ microphoneConstraints: constraints });

    expect(harness.session.start).toHaveBeenCalledWith(
      expect.objectContaining({ microphoneConstraints: constraints }),
    );
  });

  it("rejects contradictory options with RangeError without changing state", async () => {
    const onError = vi.fn();
    controller.dispose();
    controller = createRecorderController({ requireMicrophone: true, onError });

    const rejection = await controller
      .start({ microphone: false })
      .catch((caught: unknown) => caught);

    expect(rejection).toBeInstanceOf(RangeError);
    expect(harness.session.start).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(controller.getSnapshot()).toMatchObject({ status: "idle", error: null });
  });
});
