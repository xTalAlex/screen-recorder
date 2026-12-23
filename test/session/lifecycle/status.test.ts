// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "./helpers/sessionHarness";
import { captureMocks } from "./helpers/sessionMocks";
import { createDeferred } from "./helpers/stateHelpers";

vi.mock("@src/capture/screen", async () => (await import("./helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("./helpers/sessionMocks")).pipelineMocks);

describe("recorder session status", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("reports lifecycle changes and exposes getStatus", async () => {
    expect(harness.session.getStatus()).toBe("idle");

    await harness.session.start();
    expect(harness.session.getStatus()).toBe("recording");
    expect(harness.onStateChange.mock.calls).toEqual([["beginning"], ["recording"]]);

    harness.session.pause();
    harness.session.resume();
    expect(harness.session.getStatus()).toBe("recording");

    await harness.session.stop();
    expect(harness.session.getStatus()).toBe("idle");
    expect(harness.onStateChange.mock.calls).toEqual([
      ["beginning"],
      ["recording"],
      ["paused"],
      ["recording"],
      ["ending"],
      ["idle"],
    ]);
  });

  it("announces disposal", async () => {
    await harness.session.start();
    harness.session.dispose();

    expect(harness.session.getStatus()).toBe("disposed");
    expect(harness.onStateChange).toHaveBeenLastCalledWith("disposed");
  });

  it("returns to idle when stop cancels a pending start", async () => {
    const pending = createDeferred<unknown>();
    captureMocks.captureScreen.mockReturnValueOnce(pending.promise);
    const starting = harness.session.start();
    expect(harness.session.getStatus()).toBe("beginning");

    await harness.session.stop();
    expect(harness.session.getStatus()).toBe("idle");

    pending.resolve(harness.fakeCapture.capture);
    await expect(starting).resolves.toBe(false);
    expect(harness.session.getStatus()).toBe("idle");
  });
});
