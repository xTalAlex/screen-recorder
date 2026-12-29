import { afterEach, describe, expect, it, vi } from "vitest";

import {
  configureDiagnostics,
  reportError,
  reportWarning,
  resetDiagnostics,
} from "@src/support/report";

describe("reportWarning", () => {
  afterEach(() => {
    resetDiagnostics();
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

  it("contains rejected async warning handlers", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    reportWarning("warning", undefined, async () => {
      throw new Error("async handler failed");
    });
    await Promise.resolve();

    expect(error).toHaveBeenCalledWith("Recorder warning callback failed", expect.any(Error));
  });

  it("disables diagnostics by default and restores the console explicitly", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const diagnostic = vi.fn();
    const restore = configureDiagnostics({ error: diagnostic, warning: diagnostic });
    reportWarning("warning", undefined);
    reportError("error", new Error("boom"));
    restore();
    configureDiagnostics();
    reportWarning("silent", undefined);
    reportError("silent", new Error("boom"));

    expect(diagnostic).toHaveBeenCalledTimes(2);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    resetDiagnostics();
    reportWarning("restored", undefined);
    expect(warn).toHaveBeenCalledWith("restored");
  });

  it("ignores stale restores when configurations overlap", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const first = vi.fn();
    const second = vi.fn();
    const restoreFirst = configureDiagnostics({ warning: first });
    const restoreSecond = configureDiagnostics({ warning: second });
    restoreFirst();
    reportWarning("second", undefined);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith("second", undefined);
    restoreSecond();
    reportWarning("first-restored", undefined);
    restoreFirst();
    reportWarning("console", undefined);

    expect(first).toHaveBeenCalledWith("first-restored", undefined);
    expect(warn).toHaveBeenCalledWith("console");
  });

  it("survives console methods that throw", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {
      throw new Error("warn failed");
    });
    vi.spyOn(console, "error").mockImplementation(() => {
      throw new Error("error failed");
    });

    expect(() => reportWarning("warning", undefined)).not.toThrow();
    expect(() => reportError("error", new Error("boom"))).not.toThrow();
  });
});
