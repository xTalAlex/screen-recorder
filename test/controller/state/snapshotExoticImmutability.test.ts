import { describe, expect, it } from "vitest";

import { createControllerState, createControllerStore } from "@src/controller/state";

/** Custom error subclass used to verify prototype and metadata preservation. */
class CustomError extends Error {
  code = "E_CUSTOM";

  constructor(message: string) {
    super(message);
    this.name = "CustomError";
  }
}

describe("controller snapshot exotic immutability", () => {
  it("clones Date, Map, Set and RegExp into non-mutating values", () => {
    const date = new Date(1_000);
    const map = new Map([["a", 1]]);
    const set = new Set([1]);
    const regex = /abc/g;
    const state = createControllerState();
    state.error = { code: "recording-failed", message: "failed", cause: { date, map, set, regex } };
    const cause = createControllerStore(state).getSnapshot().error?.cause as {
      date: Date;
      map: Map<string, number>;
      set: Set<number>;
      regex: RegExp;
    };

    expect(cause.date).not.toBe(date);
    expect(() => cause.date.setTime(2_000)).toThrow(TypeError);
    expect(() => cause.map.set("b", 2)).toThrow(TypeError);
    expect(() => cause.set.add(2)).toThrow(TypeError);
    expect(() => {
      cause.regex.lastIndex = 2;
    }).toThrow(TypeError);
  });

  it("preserves Error stack, subclass and own fields", () => {
    const original = new CustomError("boom");
    const state = createControllerState();
    state.error = { code: "recording-failed", message: "failed", cause: original };
    const cause = createControllerStore(state).getSnapshot().error?.cause as CustomError;

    expect(cause).toBeInstanceOf(CustomError);
    expect(cause.name).toBe("CustomError");
    expect(cause.message).toBe("boom");
    expect(cause.stack).toBe(original.stack);
    expect(cause.code).toBe("E_CUSTOM");
    expect(Object.isFrozen(cause)).toBe(true);
  });

  it("preserves DOMException causes with native fields", () => {
    const original = new DOMException("denied", "NotAllowedError");
    const state = createControllerState();
    state.error = { code: "permission-denied", message: "denied", cause: original };
    const cause = createControllerStore(state).getSnapshot().error?.cause as DOMException;

    expect(cause).toBeInstanceOf(DOMException);
    expect(cause).not.toBe(original);
    expect(cause.name).toBe("NotAllowedError");
    expect(cause.message).toBe("denied");
    expect(Object.isFrozen(cause)).toBe(true);
  });
});
