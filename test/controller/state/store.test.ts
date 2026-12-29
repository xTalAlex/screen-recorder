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

  it("keeps the emit snapshot when a listener unsubscribes another listener", () => {
    const store = createControllerStore(createControllerState());
    const second = vi.fn();
    let unsubscribeSecond = () => {};
    store.subscribe(() => unsubscribeSecond());
    unsubscribeSecond = store.subscribe(second);

    store.emit();

    expect(second).toHaveBeenCalledTimes(1);
  });

  it("deep-freezes snapshots, microphones and error/result objects", () => {
    const state = createControllerState({});
    state.microphones = [{ deviceId: "mic-1", groupId: "g1", label: "Mic" }];
    state.result = { blob: new Blob(["data"]), mimeType: "video/webm", durationMs: 1 };
    state.error = { code: "recording-failed", message: "failed" };
    const snapshot = createControllerStore(state).getSnapshot();

    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.microphones)).toBe(true);
    expect(Object.isFrozen(snapshot.microphones[0])).toBe(true);
    expect(Object.isFrozen(snapshot.result)).toBe(true);
    expect(Object.isFrozen(snapshot.error)).toBe(true);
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
  it("isolates rejected async listeners and keeps notifying", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const store = createControllerStore(createControllerState());
    const after = vi.fn();
    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    store.subscribe(async () => {
      throw new Error("async listener failed");
    });
    store.subscribe(after);

    store.emit();
    await Promise.resolve();

    expect(after).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith("Recorder listener failed", expect.any(Error));
  });
});
