import { describe, expect, it } from "vitest";

import {
  createMissingVideoTrackError,
  isCaptureCancelled,
  isDeviceSelectionError,
  toRecorderError,
} from "@src/errors";

describe("capture errors", () => {
  it("recognizes cancelled capture errors", () => {
    expect(isCaptureCancelled({ name: "NotAllowedError" })).toBe(true);
    expect(isCaptureCancelled({ name: "AbortError" })).toBe(true);
    expect(isCaptureCancelled(new Error("other"))).toBe(false);
    expect(isCaptureCancelled(null)).toBe(false);
  });

  it("recognizes missing or stale selected devices", () => {
    expect(isDeviceSelectionError({ name: "OverconstrainedError" })).toBe(true);
    expect(isDeviceSelectionError({ name: "NotFoundError" })).toBe(true);
    expect(isDeviceSelectionError({ name: "NotAllowedError" })).toBe(false);
  });

  it("treats errors with a throwing name getter as non-matching", () => {
    const error = {};
    Object.defineProperty(error, "name", {
      get() {
        throw new Error("name getter failed");
      },
    });

    expect(isCaptureCancelled(error)).toBe(false);
    expect(isDeviceSelectionError(error)).toBe(false);
  });

  it("classifies a missing video track as a recording failure", () => {
    const error = createMissingVideoTrackError();

    expect(toRecorderError(error)).toEqual({
      code: "recording-failed",
      message: "Screen stream does not contain a video track",
      cause: error,
    });
  });
});
