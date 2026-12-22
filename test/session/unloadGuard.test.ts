// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createUnloadGuard,
  type UnloadGuard,
} from "../../src/session/unloadGuard";

describe("createUnloadGuard", () => {
  const guards: UnloadGuard[] = [];

  afterEach(() => {
    guards.splice(0).forEach((guard) => guard.deactivate());
    vi.restoreAllMocks();
  });

  it("prevents unload while active", () => {
    const guard = createUnloadGuard();
    guards.push(guard);
    guard.activate();

    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it("stops preventing unload after deactivate", () => {
    const guard = createUnloadGuard();
    guards.push(guard);
    guard.activate();
    guard.deactivate();

    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });

  it("registers a single listener across repeated activations", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const guard = createUnloadGuard();
    guards.push(guard);

    guard.activate();
    guard.activate();

    expect(addSpy).toHaveBeenCalledTimes(1);
  });
});
