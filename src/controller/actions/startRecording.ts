import { isControllerDisposed, type ControllerStore } from "@src/controller/state";
import { toRecorderError } from "@src/errors";
import type { RecorderSession } from "@src/session/types";

/** Creates the async start action used by the recorder controller. */
export function createStartAction(
  store: ControllerStore,
  session: RecorderSession,
): () => Promise<boolean> {
  const { state } = store;

  return async function start(): Promise<boolean> {
    let started = false;
    const canStart =
      !isControllerDisposed(state) &&
      (state.status === "idle" || state.status === "stopped" || state.status === "error");
    if (canStart) {
      state.result = null;
      state.elapsedMs = 0;
      state.error = null;
      state.status = "requesting";
      store.emit();
      try {
        started = await session.start();
        if (!isControllerDisposed(state) && state.status === "requesting") {
          state.status = started ? "recording" : "idle";
          store.emit();
        } else if (isControllerDisposed(state)) {
          started = false;
        }
      } catch (error) {
        if (!isControllerDisposed(state)) {
          const recorderError = toRecorderError(error);
          state.error = recorderError;
          state.status = "error";
          store.emit();
          throw recorderError;
        }
        started = false;
      }
    }
    return started;
  };
}
