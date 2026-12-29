import { afterEach, describe, expect, it, vi } from "vitest";

import { resetDiagnostics } from "@src/support/diagnostics";
import { reportError, reportWarning } from "@src/support/report";

describe("reportWarning", () => {
  afterEach(() => {
    resetDiagnostics();
    vi.restoreAllMocks();
  });

  it("delivers structured warnings with an optional cause to the handler", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const handler = vi.fn();
    const cause = new Error("boom");

    reportWarning({ code: "mixer-fallback", message: "warning", cause }, handler);
    reportWarning({ code: "silent-recording", message: "silent" }, handler);

    expect(handler).toHaveBeenNthCalledWith(1, {
      code: "mixer-fallback",
      message: "warning",
      cause,
    });
    expect(handler).toHaveBeenNthCalledWith(2, { code: "silent-recording", message: "silent" });
    expect(warn).not.toHaveBeenCalled();
  });

  it("contains failures thrown by the warning handler", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() =>
      reportWarning({ code: "silent-recording", message: "warning" }, () => {
        throw new Error("handler failed");
      }),
    ).not.toThrow();
    expect(error).toHaveBeenCalled();
  });

  it("contains rejected async warning handlers", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    reportWarning({ code: "silent-recording", message: "warning" }, async () => {
      throw new Error("async handler failed");
    });
    await Promise.resolve();

    expect(error).toHaveBeenCalledWith("Recorder warning callback failed", expect.any(Error));
  });

  it("reports non-fatal errors through the error diagnostic", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    reportError("error", new Error("boom"));

    expect(error).toHaveBeenCalledWith("error", expect.any(Error));
  });
});
