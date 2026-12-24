import { invokeCallback } from "@src/controller/callbacks/notify";
import { clearResult, setResult } from "@src/controller/preview";
import type { ControllerStore } from "@src/controller/state";
import { mapSessionStatus, transitionControllerStatus } from "@src/controller/status";
import { toRecorderError, type RecorderError, type RecorderErrorClassifier } from "@src/errors";
import type { RecordingResult } from "@src/recording/types";
import type { RecorderSessionOptions } from "@src/session/types";

/** Session callbacks required by the recorder controller. */
export type ControllerSessionCallbacks = Pick<
  RecorderSessionOptions,
  "onElapsed" | "onStopped" | "onError" | "onStateChange"
>;

/** Controller-level options consumed by the session callback bridge. */
export interface CallbackOptions {
  preview: boolean;
  classifyError?: RecorderErrorClassifier;
  onStopped?: (result: RecordingResult) => void;
  onError?: (error: RecorderError) => void;
}

/** Builds session callbacks that mirror session events into the store. */
export function createSessionCallbacks(
  store: ControllerStore,
  options: CallbackOptions,
): ControllerSessionCallbacks {
  const { state } = store;
  return {
    onElapsed(ms) {
      state.elapsedMs = ms;
      store.emit();
    },
    onStateChange(sessionStatus) {
      const status = mapSessionStatus(sessionStatus, state.status);
      if (status !== state.status) {
        transitionControllerStatus(state, status);
        store.emit();
      }
    },
    onStopped(result) {
      setResult(state, result, options.preview);
      state.elapsedMs = result.durationMs;
      transitionControllerStatus(state, "stopped");
      store.emit();
      invokeCallback(() => options.onStopped?.(result));
    },
    onError(error) {
      const recorderError = toRecorderError(error, options.classifyError);
      clearResult(state);
      state.error = recorderError;
      transitionControllerStatus(state, "error");
      store.emit();
      invokeCallback(() => options.onError?.(recorderError));
    },
  };
}
