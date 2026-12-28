import { afterEach, describe, expect, it, vi } from "vitest";

import { reportWarning } from "@src/support/report";

describe("reportWarning", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the provided handler instead of console.warn", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const handler = vi.fn();

    reportWarning("warning", new Error("boom"), handler);

    expect(handler).toHaveBeenCalledWith("warning", expect.any(Error));
    expect(warn).not.toHaveBeenCalled();
  });

  it("contains failures thrown by the warning handler", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() =>
      reportWarning("warning", new Error("boom"), () => {
        throw new Error("handler failed");
      }),
    ).not.toThrow();
    expect(error).toHaveBeenCalled();
  });
});
