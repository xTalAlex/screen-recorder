import { createRecordingFailedError } from "@src/errors";
import { invokeCallback } from "@src/support/callbacks";
import { cleanupSafely } from "@src/support/safeRun";

/** Removes every handler installed on the MediaRecorder instance. */
export function detachRecorderHandlers(recorder: MediaRecorder): void {
  recorder.ondataavailable = null;
  recorder.onstop = null;
  recorder.onerror = null;
}

/** Calls stop only when the recorder is not already inactive. */
export function stopRecorderSafely(recorder: MediaRecorder): void {
  if (recorder.state !== "inactive") cleanupSafely(() => recorder.stop());
}

/** Tracks the first recorder error and rejects any pending stop operation. */
export interface RecorderErrorState {
  getError(): Error | null;
  setPendingReject(reject: ((error: Error) => void) | null): void;
  fail(error: Error): void;
  markSettled(): void;
  handleError(event: Event): void;
}

/** Creates error state that detaches handlers and settles a pending stop. */
export function createRecorderErrorState(
  recorder: MediaRecorder,
  onError: ((error: Error) => void) | undefined,
  clearTimer: () => void,
): RecorderErrorState {
  let recorderError: Error | null = null;
  let settled = false;
  let pendingReject: ((error: Error) => void) | null = null;

  const markSettled = (): void => {
    settled = true;
  };

  const fail = (error: Error): void => {
    settled = true;
    clearTimer();
    detachRecorderHandlers(recorder);
    const reject = pendingReject;
    pendingReject = null;
    if (reject !== null) reject(error);
  };

  const handleError = (event: Event): void => {
    if (!settled && recorderError === null) {
      const error = createRecordingFailedError((event as { error?: unknown }).error);
      recorderError = error;
      invokeCallback(onError, error);
      fail(error);
    }
  };

  return {
    getError: () => recorderError,
    setPendingReject: (reject) => {
      pendingReject = reject;
    },
    fail,
    markSettled,
    handleError,
  };
}
