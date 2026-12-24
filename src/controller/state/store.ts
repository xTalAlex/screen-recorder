import { createControllerSnapshot, type ControllerState } from "@src/controller/state/state";
import type { RecorderSnapshot } from "@src/controller/types";

/** Observable wrapper around the mutable controller state. */
export interface ControllerStore {
  state: ControllerState;
  getSnapshot(): RecorderSnapshot;
  subscribe(listener: () => void): () => void;
  emit(): void;
  clearListeners(): void;
}

/** Creates a minimal framework-agnostic store with stable snapshots. */
export function createControllerStore(state: ControllerState): ControllerStore {
  const listeners = new Set<() => void>();
  let snapshot = createControllerSnapshot(state);

  function emit(): void {
    snapshot = createControllerSnapshot(state);
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function clearListeners(): void {
    listeners.clear();
  }

  return {
    state,
    getSnapshot: () => snapshot,
    subscribe,
    emit,
    clearListeners,
  };
}
