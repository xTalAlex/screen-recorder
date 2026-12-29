import { buildStartOptions, type StartDefaults } from "@src/controller/actions/startOptions";
import { invokeCallback } from "@src/support/callbacks";
import { clearResult } from "@src/controller/preview";
import { type ControllerStore } from "@src/controller/state";
import { isControllerDisposed, transitionControllerStatus } from "@src/controller/status";
import type { RecorderControllerStartOptions } from "@src/controller/types";
import { toRecorderError } from "@src/errors";
import { assertCaptureOptions } from "@src/capture/screen/validateCaptureOptions";
import type { CaptureOptions } from "@src/capture/screen";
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
      const nextSelected = startOptions.microphoneDeviceId ?? state.selectedMicrophoneId;
      const nextMuted = startOptions.microphoneMuted ?? state.microphoneMuted;
      const pendingState = {
        ...state,
        selectedMicrophoneId: nextSelected,
        microphoneMuted: nextMuted,
      };
      const sessionOptions = buildStartOptions(pendingState, startOptions, defaults);
      assertCaptureOptions(sessionOptions as CaptureOptions);
      clearResult(state);
      state.elapsedMs = 0;
      state.error = null;
      state.selectedMicrophoneId = nextSelected;
      state.microphoneMuted = nextMuted;
      transitionControllerStatus(state, "requesting");
      store.emit();
      try {
        started = await session.start(sessionOptions);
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
      const startupError = state.error;
      const failedStart =
        !isControllerDisposed(state) &&
        !started &&
        state.status === "error" &&
        startupError !== null;
      if (failedStart) throw startupError;
    }
    return started;
  };
}
