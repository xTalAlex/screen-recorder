import { afterEach, describe, expect, it, vi } from "vitest";

import { configureDiagnostics, reportError, reportWarning } from "@src/support/report";

describe("reportWarning", () => {
  afterEach(() => {
    configureDiagnostics();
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

    reportWarning("warning", undefined, async () => {
      throw new Error("async handler failed");
    });
    await Promise.resolve();

    expect(error).toHaveBeenCalledWith("Recorder warning callback failed", expect.any(Error));
  });

  it("allows diagnostics to be replaced or disabled", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const diagnostic = vi.fn();
    configureDiagnostics({ error: diagnostic, warning: diagnostic });

    reportWarning("warning", undefined);
    reportError("error", new Error("boom"));
    configureDiagnostics({});

    expect(diagnostic).toHaveBeenCalledTimes(2);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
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
