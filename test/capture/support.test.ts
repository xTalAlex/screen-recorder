// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isCaptureCancelled, isRecordingSupported } from "../../src/capture";

describe("recording support", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", {
      mediaDevices: { getDisplayMedia: vi.fn() },
    });
    vi.stubGlobal("VideoEncoder", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("checks browser recording support", () => {
    expect(isRecordingSupported()).toBe(true);

    vi.stubGlobal("navigator", { mediaDevices: {} });
    expect(isRecordingSupported()).toBe(false);
  });

  it("recognizes cancelled capture errors", () => {
    expect(isCaptureCancelled({ name: "NotAllowedError" })).toBe(true);
    expect(isCaptureCancelled({ name: "AbortError" })).toBe(true);
    expect(isCaptureCancelled(new Error("other"))).toBe(false);
    expect(isCaptureCancelled(null)).toBe(false);
  });
});
