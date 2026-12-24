import { describe, expect, it } from "vitest";

import { getRecorderErrorCode, toRecorderError } from "@src/controller/errors";

function withName(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

describe("controller errors", () => {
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

  it("classifies unknown failures and wraps their cause", () => {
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
  });
});
