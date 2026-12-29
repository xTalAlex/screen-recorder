import { afterEach, describe, expect, it, vi } from "vitest";

import { getRecorderErrorCode, toRecorderError } from "@src/errors";

describe("recorder error classifier validation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("falls back when a runtime classifier returns an invalid code", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("failure");

    const result = toRecorderError(error, (() => "not-a-code") as never);

    expect(result.code).toBe("recording-failed");
    expect(result.cause).toBe(error);
  });

  it("survives an error whose name getter throws", () => {
    const error = {};
    Object.defineProperty(error, "name", {
      get() {
        throw new Error("name getter failed");
      },
    });

    expect(getRecorderErrorCode(error)).toBe("recording-failed");
    expect(toRecorderError(error, () => "unsupported").code).toBe("unsupported");
  });
});
