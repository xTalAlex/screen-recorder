import { afterEach, describe, expect, it, vi } from "vitest";

import { withTimeout } from "@src/support/withTimeout";

describe("withTimeout", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("resolves when the promise settles in time", async () => {
    await expect(withTimeout(Promise.resolve(3), 100, "timed out")).resolves.toBe(3);
  });

  it("rejects with the provided message after the timeout", async () => {
    vi.useFakeTimers();
    const pending = new Promise<number>(() => {});
    const result = withTimeout(pending, 100, "timed out");

    vi.advanceTimersByTime(100);

    await expect(result).rejects.toThrow("timed out");
  });
});
