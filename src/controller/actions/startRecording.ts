import { buildStartOptions, type StartDefaults } from "@src/controller/actions/startOptions";
import { invokeCallback } from "@src/controller/callbacks/notify";
import { clearResult } from "@src/controller/preview";
import { type ControllerStore } from "@src/controller/state";
import { isControllerDisposed, transitionControllerStatus } from "@src/controller/status";
import type { RecorderControllerStartOptions } from "@src/controller/types";
import { toRecorderError } from "@src/errors";
import type { RecorderSession } from "@src/session/types";

/** Creates the async start action used by the recorder controller. */
export function createStartAction(
  store: ControllerStore,
  session: RecorderSession,
  defaults: StartDefaults,
): (options?: RecorderControllerStartOptions) => Promise<boolean> {
  const { state } = store;

  return async function start(startOptions: RecorderControllerStartOptions = {}): Promise<boolean> {
    let started = false;
    const canStart =
      !isControllerDisposed(state) &&
      (state.status === "idle" || state.status === "stopped" || state.status === "error");
    if (canStart) {
      clearResult(state);
      state.elapsedMs = 0;
      state.error = null;
      transitionControllerStatus(state, "requesting");
      if (startOptions.microphoneDeviceId !== undefined) {
        state.selectedMicrophoneId = startOptions.microphoneDeviceId;
      }
      if (startOptions.microphoneMuted !== undefined) {
        state.microphoneMuted = startOptions.microphoneMuted;
      }
      store.emit();
      try {
        started = await session.start(buildStartOptions(state, startOptions, defaults));
        if (!isControllerDisposed(state) && state.status === "requesting") {
          transitionControllerStatus(state, started ? "recording" : "idle");
          store.emit();
        } else if (isControllerDisposed(state)) {
          started = false;
        }
      } catch (error) {
        if (!isControllerDisposed(state)) {
          const recorderError = toRecorderError(error, defaults.classifyError);
          state.error = recorderError;
          transitionControllerStatus(state, "error");
          store.emit();
          invokeCallback(() => defaults.onError?.(recorderError));
          throw recorderError;
        }
        started = false;
      }
    }
    return started;
  };
}
