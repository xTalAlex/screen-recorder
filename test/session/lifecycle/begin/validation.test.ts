// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSessionHarness } from "../helpers/sessionHarness";
import { captureMocks } from "../helpers/sessionMocks";

vi.mock("@src/capture/screen", async () => (await import("../helpers/sessionMocks")).captureMocks);
vi.mock("@src/recording", async () => (await import("../helpers/sessionMocks")).pipelineMocks);

describe("recorder session direct start validation", () => {
  let harness: ReturnType<typeof installSessionHarness>;

  beforeEach(() => {
    harness = installSessionHarness();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("rejects a non-function onMicrophoneError before capture starts", async () => {
    await expect(harness.session.start({ onMicrophoneError: "bad" as never })).rejects.toThrow(
      TypeError,
    );
    expect(captureMocks.captureScreen).not.toHaveBeenCalled();
  });
});
