import { afterEach, describe, expect, it, vi } from "vitest";

import { toRecorderError } from "@src/errors";

describe("recorder error classifier safety", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("falls back to the default classifier when a custom classifier throws", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("Permission denied");
    error.name = "NotAllowedError";
    const classifierError = new Error("Classifier failed");

    const result = toRecorderError(error, () => {
      throw classifierError;
    });

    expect(result).toEqual({
      code: "permission-denied",
      message: "Permission denied",
      cause: error,
    });
    expect(consoleError).toHaveBeenCalledWith("Recorder error classifier failed", classifierError);
  });

  it("keeps the existing code when the classifier throws on a normalized error", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const wrapped = toRecorderError(new Error("Unsupported"));
    const reclassified = { ...wrapped, code: "unsupported" as const };

    expect(
      toRecorderError(reclassified, () => {
        throw new Error("Classifier failed");
      }),
    ).toBe(reclassified);
  });

  it("reads an exotic message getter once when reclassifying", () => {
    let reads = 0;
    const exotic = {
      code: "cancelled" as const,
      get message() {
        reads += 1;
        return reads === 1 ? "cancelled by user" : 42;
      },
    };

    const result = toRecorderError(exotic, () => "recording-failed");

    expect(reads).toBe(1);
    expect(result).toEqual({ code: "recording-failed", message: "cancelled by user" });
  });
});
