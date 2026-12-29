import { invokeCallback } from "@src/support/callbacks";
import { clearResult, setResult } from "@src/controller/preview";
import type { ControllerStore } from "@src/controller/state";
import {
  isControllerDisposed,
  mapSessionStatus,
  transitionControllerStatus,
} from "@src/controller/status";
import { toRecorderError, type RecorderError, type RecorderErrorClassifier } from "@src/errors";
import type { RecordingResult } from "@src/recording/types";
import type { RecorderSessionOptions, SessionStatus } from "@src/session/types";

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
  let sessionStatus: SessionStatus = "idle";
  let pendingCompletion: (() => void) | null = null;

  function flushCompletion(): void {
    if (isControllerDisposed(state)) {
      pendingCompletion = null;
    } else if (sessionStatus === "idle" && pendingCompletion !== null) {
      const notify = pendingCompletion;
      pendingCompletion = null;
      notify();
    }
  }

  return {
    onElapsed(ms) {
      state.elapsedMs = ms;
      store.emit();
    },
    onStateChange(nextSessionStatus) {
      sessionStatus = nextSessionStatus;
      if (nextSessionStatus === "disposed") pendingCompletion = null;
      const status = mapSessionStatus(nextSessionStatus, state.status);
      if (status !== state.status) {
        transitionControllerStatus(state, status);
        store.emit();
      }
      flushCompletion();
    },
    onStopped(result) {
      setResult(state, result, options.preview);
      state.elapsedMs = result.durationMs;
      transitionControllerStatus(state, "stopped");
      pendingCompletion = () => {
        store.emit();
        invokeCallback(() => options.onStopped?.(result));
      };
      flushCompletion();
    },
    onError(error) {
      const recorderError = toRecorderError(error, options.classifyError);
      clearResult(state);
      state.error = recorderError;
      transitionControllerStatus(state, "error");
      pendingCompletion = () => {
        store.emit();
        invokeCallback(() => options.onError?.(recorderError));
      };
      flushCompletion();
    },
  };
}
