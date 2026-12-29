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

    reportWarning("silent-recording", "warning", undefined);
    reportError("error", new Error("boom"));
    restore();
    configureDiagnostics();
    reportWarning("silent-recording", "silent", undefined);
    reportError("silent", new Error("boom"));

    expect(warning).toHaveBeenCalledWith({ code: "silent-recording", message: "warning" });
    expect(errorHandler).toHaveBeenCalledWith("error", expect.any(Error));
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    resetDiagnostics();
    reportWarning("silent-recording", "restored", undefined);
    expect(warn).toHaveBeenCalledWith("restored");
  });

  it("ignores stale restores when configurations overlap", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const first = vi.fn();
    const second = vi.fn();
    const restoreFirst = configureDiagnostics({ warning: first });
    const restoreSecond = configureDiagnostics({ warning: second });
    restoreFirst();
    reportWarning("silent-recording", "second", undefined);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith({ code: "silent-recording", message: "second" });
    restoreSecond();
    reportWarning("silent-recording", "first-restored", undefined);
    restoreFirst();
    reportWarning("silent-recording", "console", undefined);

    expect(first).toHaveBeenCalledWith({ code: "silent-recording", message: "first-restored" });
    expect(warn).toHaveBeenCalledWith("console");
  });

  it("logs causes with console warnings and survives throwing consoles", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const cause = new Error("boom");

    reportWarning("mixer-fallback", "warning", cause);
    expect(warn).toHaveBeenCalledWith("warning", cause);

    warn.mockImplementation(() => {
      throw new Error("warn failed");
    });
    vi.spyOn(console, "error").mockImplementation(() => {
      throw new Error("error failed");
    });

    expect(() => reportWarning("silent-recording", "warning", undefined)).not.toThrow();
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

    expect(() => reportWarning("silent-recording", "warning", undefined)).not.toThrow();
    reportWarning("silent-recording", "warning", undefined);
    await Promise.resolve();

    expect(warning).toHaveBeenCalledTimes(2);
  });
});
