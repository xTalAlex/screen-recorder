// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRecorderController } from "@src/controller";
import type { RecorderController } from "@src/controller";

import { stubObjectUrls } from "../helpers/objectUrlStubs";
import { createRecordingResult } from "../helpers/recordingResultFixture";
import { createSessionHarness, type SessionHarness } from "../helpers/sessionHarness";

const sessionMocks = vi.hoisted(() => ({ createRecorderSession: vi.fn() }));

vi.mock("@src/session/createRecorderSession", () => sessionMocks);

describe("createRecorderController preview", () => {
  let harness: SessionHarness;
  let controller: RecorderController;
  let urls: { create: ReturnType<typeof vi.fn>; revoke: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    urls = stubObjectUrls();
    harness = createSessionHarness();
    sessionMocks.createRecorderSession.mockImplementation(harness.create);
    controller = createRecorderController();
  });

  afterEach(() => {
    controller.dispose();
    vi.clearAllMocks();
  });

  it("does not create a preview URL by default", async () => {
    await controller.start();
    harness.getCallbacks().onStateChange?.("ending");
    harness.getCallbacks().onStopped(createRecordingResult());

    expect(urls.create).not.toHaveBeenCalled();
    expect(controller.getSnapshot().previewUrl).toBeNull();
  });

  it("creates and revokes a preview URL when preview is enabled", async () => {
    controller.dispose();
    controller = createRecorderController({ preview: true });
    await controller.start();
    const result = createRecordingResult();
    harness.getCallbacks().onStateChange?.("ending");
    harness.getCallbacks().onStopped(result);
    harness.getCallbacks().onStateChange?.("idle");

    expect(urls.create).toHaveBeenCalledWith(result.blob);
    expect(controller.getSnapshot().previewUrl).toBe("blob:preview");

    controller.discard();
    expect(urls.revoke).toHaveBeenCalledWith("blob:preview");
  });

  it("revokes the preview URL on start and dispose", async () => {
    controller.dispose();
    controller = createRecorderController({ preview: true });
    await controller.start();
    harness.getCallbacks().onStateChange?.("ending");
    harness.getCallbacks().onStopped(createRecordingResult());

    await controller.start();
    expect(urls.revoke).toHaveBeenCalledTimes(1);

    harness.getCallbacks().onStateChange?.("ending");
    harness.getCallbacks().onStopped(createRecordingResult());
    controller.dispose();
    expect(urls.revoke).toHaveBeenCalledTimes(2);
    expect(controller.getSnapshot().previewUrl).toBeNull();
  });
});
