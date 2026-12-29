import { afterEach, describe, expect, it, vi } from "vitest";

import { configureDiagnostics, resetDiagnostics } from "@src/support/diagnostics";
import { reportError, reportWarning } from "@src/support/report";

describe("diagnostics", () => {
  afterEach(() => {
    resetDiagnostics();
    vi.restoreAllMocks();
  });

  it("routes warnings and errors to configured handlers instead of console", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const warning = vi.fn();
    const errorHandler = vi.fn();
    const restore = configureDiagnostics({ error: errorHandler, warning });

    reportWarning({ code: "silent-recording", message: "warning" });
    reportError("error", new Error("boom"));
    restore();
    configureDiagnostics();
    reportWarning({ code: "silent-recording", message: "silent" });
    reportError("silent", new Error("boom"));

    expect(warning).toHaveBeenCalledWith({ code: "silent-recording", message: "warning" });
    expect(errorHandler).toHaveBeenCalledWith("error", expect.any(Error));
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    resetDiagnostics();
    reportWarning({ code: "silent-recording", message: "restored" });
    expect(warn).toHaveBeenCalledWith("restored");
  });

  it("ignores stale restores when configurations overlap", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const first = vi.fn();
    const second = vi.fn();
    const restoreFirst = configureDiagnostics({ warning: first });
    const restoreSecond = configureDiagnostics({ warning: second });
    restoreFirst();
    reportWarning({ code: "silent-recording", message: "second" });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith({ code: "silent-recording", message: "second" });
    restoreSecond();
    reportWarning({ code: "silent-recording", message: "first-restored" });
    restoreFirst();
    reportWarning({ code: "silent-recording", message: "console" });

    expect(first).toHaveBeenCalledWith({ code: "silent-recording", message: "first-restored" });
    expect(warn).toHaveBeenCalledWith("console");
  });

  it("logs causes with console warnings and survives throwing consoles", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const cause = new Error("boom");

    reportWarning({ code: "mixer-fallback", message: "warning", cause });
    expect(warn).toHaveBeenCalledWith("warning", cause);

    warn.mockImplementation(() => {
      throw new Error("warn failed");
    });
    vi.spyOn(console, "error").mockImplementation(() => {
      throw new Error("error failed");
    });

    expect(() => reportWarning({ code: "silent-recording", message: "warning" })).not.toThrow();
    expect(() => reportError("error", cause)).not.toThrow();
  });

  it("contains throwing and rejecting diagnostic handlers", async () => {
    const warning = vi
      .fn()
      .mockImplementationOnce(() => {
        throw new Error("sync");
      })
      .mockRejectedValueOnce(new Error("async"));
    configureDiagnostics({ warning });

    expect(() => reportWarning({ code: "silent-recording", message: "warning" })).not.toThrow();
    reportWarning({ code: "silent-recording", message: "warning" });
    await Promise.resolve();

    expect(warning).toHaveBeenCalledTimes(2);
  });
});
