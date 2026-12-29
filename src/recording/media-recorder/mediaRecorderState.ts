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

/** Tracks the first recorder error and rejects the shared stop result. */
export interface RecorderErrorState {
  getError(): Error | null;
  fail(error: Error): void;
  markSettled(): void;
  handleError(event: Event): void;
}

/** Creates error state that detaches handlers and rejects the stop result. */
export function createRecorderErrorState(
  recorder: MediaRecorder,
  onError: ((error: Error) => void) | undefined,
  onReject: (error: Error) => void,
  clearTimer: () => void,
): RecorderErrorState {
  let recorderError: Error | null = null;
  let settled = false;

  const markSettled = (): void => {
    settled = true;
  };

  const fail = (error: Error): void => {
    settled = true;
    clearTimer();
    detachRecorderHandlers(recorder);
    onReject(error);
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
    fail,
    markSettled,
    handleError,
  };
}
