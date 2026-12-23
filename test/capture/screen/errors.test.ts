import { describe, expect, it } from "vitest";

import { isCaptureCancelled } from "../../../src/capture/screen";

describe("capture errors", () => {
  it("recognizes cancelled capture errors", () => {
    expect(isCaptureCancelled({ name: "NotAllowedError" })).toBe(true);
    expect(isCaptureCancelled({ name: "AbortError" })).toBe(true);
    expect(isCaptureCancelled(new Error("other"))).toBe(false);
    expect(isCaptureCancelled(null)).toBe(false);
  });
});
