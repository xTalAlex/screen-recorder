// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";
import type { RecorderError } from "@src/errors";

import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController startup errors", () => {
  let harness: SessionHarness;
  let controller: RecorderController;

  beforeEach(() => {
    harness = createSessionHarness();
    sessionMocks.createRecorderSession.mockImplementation(harness.create);
  });

  afterEach(() => {
    controller.dispose();
    vi.clearAllMocks();
  });

  it("rejects start when session reports an error while starting", async () => {
    const onError = vi.fn();
    const error: RecorderError = { code: "recording-failed", message: "encoding failed" };
    harness.session.start.mockImplementationOnce(async () => {
      harness.getCallbacks().onError(error);
      return false;
    });
    controller = createRecorderController({ onError });

    const rejection = await controller.start().catch((caught: unknown) => caught);

    expect(rejection).toEqual(error);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(error);
    expect(controller.getSnapshot()).toMatchObject({ status: "error", error });
  });
});
