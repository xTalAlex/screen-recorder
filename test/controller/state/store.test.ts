import { afterEach, describe, expect, it, vi } from "vitest";

import { createControllerState, createControllerStore } from "@src/controller/state";

describe("controller store", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps snapshots stable until changes are emitted", () => {
    const state = createControllerState();
    const store = createControllerStore(state);
    const initial = store.getSnapshot();

    expect(initial.status).toBe("idle");
    expect(store.getSnapshot()).toBe(initial);

    state.elapsedMs = 500;
    expect(store.getSnapshot()).toBe(initial);

    store.emit();
    expect(store.getSnapshot()).not.toBe(initial);
    expect(store.getSnapshot().elapsedMs).toBe(500);
  });

  it("notifies subscribers until unsubscribe or clearListeners", () => {
    const store = createControllerStore(createControllerState());
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.emit();
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.emit();
    expect(listener).toHaveBeenCalledTimes(1);

    store.subscribe(listener);
    store.clearListeners();
    store.emit();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("isolates subscriber failures and keeps notifying", () => {
    const error = new Error("listener failed");
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const store = createControllerStore(createControllerState());
    const after = vi.fn();
    store.subscribe(() => {
      throw error;
    });
    store.subscribe(after);

    expect(() => store.emit()).not.toThrow();
    expect(after).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith("Recorder listener failed", error);
  });
});
