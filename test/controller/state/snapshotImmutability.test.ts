import { describe, expect, it } from "vitest";

import { createControllerState, createControllerStore } from "@src/controller/state";

describe("controller snapshot deep immutability", () => {
  it("clones nested values without freezing caller-owned objects", () => {
    const cause = { reason: "denied" };
    const originalError = { code: "permission-denied" as const, message: "Denied", cause };
    const originalResult = { blob: new Blob(["data"]), mimeType: "video/webm", durationMs: 1 };
    const state = createControllerState();
    state.error = originalError;
    state.result = originalResult;
    state.microphonesError = originalError;
    const snapshot = createControllerStore(state).getSnapshot();

    expect(snapshot.error).not.toBe(originalError);
    expect(snapshot.error?.cause).not.toBe(cause);
    expect(snapshot.result).not.toBe(originalResult);
    expect(Object.isFrozen(snapshot.error)).toBe(true);
    expect(Object.isFrozen(snapshot.error?.cause)).toBe(true);
    expect(Object.isFrozen(originalError)).toBe(false);
    expect(Object.isFrozen(originalResult)).toBe(false);
    expect(Object.isFrozen(cause)).toBe(false);
  });

  it("clones shareable exotic causes instead of exposing mutable references", () => {
    const cause = new Date(1_000);
    const state = createControllerState();
    state.error = { code: "recording-failed", message: "failed", cause };
    const snapshot = createControllerStore(state).getSnapshot();

    expect(snapshot.error?.cause).not.toBe(cause);
    expect(snapshot.error?.cause).toBeInstanceOf(Date);
    expect(Object.isFrozen(snapshot.error?.cause)).toBe(true);
  });
});
