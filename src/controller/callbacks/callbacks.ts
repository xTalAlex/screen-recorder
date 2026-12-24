import type { ControllerStore } from "@src/controller/state";
import { toRecorderError } from "@src/errors";
import { mapSessionStatus } from "@src/controller/state";
import type { RecorderSessionOptions } from "@src/session/types";

/** Session callbacks required by the recorder controller. */
export type ControllerSessionCallbacks = Pick<
  RecorderSessionOptions,
  "onElapsed" | "onStopped" | "onError" | "onStateChange"
>;

/** Builds session callbacks that mirror session events into the store. */
export function createSessionCallbacks(store: ControllerStore): ControllerSessionCallbacks {
  const { state } = store;
  return {
    onElapsed(ms) {
      state.elapsedMs = ms;
      store.emit();
    },
    onStateChange(sessionStatus) {
      const status = mapSessionStatus(sessionStatus, state.status);
      if (status !== state.status) {
        state.status = status;
        store.emit();
      }
    },
    onStopped(result) {
      state.result = result;
      state.elapsedMs = result.durationMs;
      state.status = "stopped";
      store.emit();
    },
    onError(error) {
      state.result = null;
      state.error = toRecorderError(error);
      state.status = "error";
      store.emit();
    },
  };
}
