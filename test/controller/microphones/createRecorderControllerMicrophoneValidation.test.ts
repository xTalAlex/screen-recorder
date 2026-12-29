// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController microphone option validation", () => {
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

  it("reports invalid listing options through snapshot and onError", async () => {
    const onError = vi.fn();
    controller.dispose();
    controller = createRecorderController({ onError });

    const rejection = await controller
      .loadMicrophones({ requestPermission: "yes" as never })
      .catch((caught) => caught);

    expect(rejection).toMatchObject({ code: "recording-failed" });
    expect(controller.getSnapshot().microphonesError).toEqual(rejection);
    expect(onError).toHaveBeenCalledWith(rejection);
  });

  it("ignores invalid options after dispose", async () => {
    controller.dispose();

    await expect(
      controller.loadMicrophones({ requestPermission: "yes" as never }),
    ).resolves.toBeUndefined();
    expect(controller.getSnapshot().microphonesError).toBeNull();
  });
});
