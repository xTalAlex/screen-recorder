import { afterEach, describe, expect, it, vi } from "vitest";

import { createRepeatedCallback, invokeCallback } from "@src/support/callbacks";

describe("recorder callback isolation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("captures rejected async callbacks", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const failure = new Error("async failure");

    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    invokeCallback(async () => {
      throw failure;
    });
    await Promise.resolve();

    expect(report).toHaveBeenCalledWith("Recorder callback failed", failure);
  });

  it("reports repeated callback failures only once", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const callback = createRepeatedCallback(() => {
      throw new Error("tick failure");
    });

    callback();
    callback();
    callback();

    expect(report).toHaveBeenCalledTimes(1);
  });
});
