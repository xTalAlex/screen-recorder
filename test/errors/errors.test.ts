import { describe, expect, it } from "vitest";

import { createUnsupportedBrowserError, getRecorderErrorCode, toRecorderError } from "@src/errors";

function withName(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

describe("recorder errors", () => {
  it("classifies errors by structured name", () => {
    expect(getRecorderErrorCode(withName("NotAllowedError", "Permission denied"))).toBe(
      "permission-denied",
    );
    expect(getRecorderErrorCode(withName("NotSupportedError", "Unsupported"))).toBe("unsupported");
    expect(getRecorderErrorCode(withName("AbortError", "Aborted"))).toBe("cancelled");
    expect(getRecorderErrorCode(new Error("Screen capture is not supported"))).toBe(
      "recording-failed",
    );
  });

  it("tags unsupported browser errors", () => {
    const error = createUnsupportedBrowserError("Unsupported");
    expect(error.name).toBe("NotSupportedError");
    expect(getRecorderErrorCode(error)).toBe("unsupported");
  });

  it("classifies unknown failures and supports custom classifiers", () => {
    const error = new Error("Encoder failed");
    expect(toRecorderError(error)).toEqual({
      code: "recording-failed",
      message: "Encoder failed",
      cause: error,
    });
    expect(toRecorderError("plain failure")).toEqual({
      code: "recording-failed",
      message: "plain failure",
      cause: "plain failure",
    });
    expect(toRecorderError(error, () => "unsupported").code).toBe("unsupported");
  });

  it("returns an existing RecorderError unchanged", () => {
    const wrapped = toRecorderError(new Error("Encoder failed"));
    expect(toRecorderError(wrapped)).toBe(wrapped);
  });

  it("reclassifies existing RecorderError values with custom classifiers", () => {
    const cause = new Error("Encoder failed");
    const wrapped = toRecorderError(cause);

    expect(toRecorderError(wrapped, () => "unsupported")).toEqual({
      ...wrapped,
      code: "unsupported",
    });
    expect(toRecorderError(wrapped, () => wrapped.code)).toBe(wrapped);
  });
});
