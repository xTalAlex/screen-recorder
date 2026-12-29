import {
  createRecordingCancelledError,
  createRecordingError,
  createRecordingFailedError,
} from "@src/errors";
import {
  createRecorderErrorState,
  detachRecorderHandlers,
  stopRecorderSafely,
} from "@src/recording/media-recorder/mediaRecorderState";
import type { MediaRecorderControlsDeps } from "@src/recording/media-recorder/types";
import { STOP_TIMEOUT_MS } from "@src/recording/timeouts";
import type { RecordingResult } from "@src/recording/types";

/** Stop, cancel and error handling for one MediaRecorder instance. */
export interface MediaRecorderStopControls {
  handleError(event: Event): void;
  stop(): Promise<RecordingResult>;
  cancel(): Promise<void>;
}

/** Creates cached stop/cancel promises and detaches handlers after settling. */
export function createMediaRecorderStop(
  deps: MediaRecorderControlsDeps,
): MediaRecorderStopControls {
  const { recorder, chunks, mimeType, elapsed, onError } = deps;
  let stopPromise: Promise<RecordingResult> | null = null;
  let cancelPromise: Promise<void> | null = null;
  let timeout: ReturnType<typeof setTimeout> | null = null;

  const clearTimer = (): void => {
    if (timeout !== null) {
      clearTimeout(timeout);
      timeout = null;
    }
  };
  const errors = createRecorderErrorState(recorder, onError, clearTimer);

  const createStopPromise = (): Promise<RecordingResult> =>
    new Promise<RecordingResult>((resolve, reject) => {
      const durationMs = Math.max(1, Math.round(elapsed.getElapsedMs()));
      const recorderError = errors.getError();
      if (recorderError !== null) {
        stopRecorderSafely(recorder);
        reject(recorderError);
      } else {
        errors.setPendingReject(reject);
        recorder.onstop = () => {
          clearTimer();
          detachRecorderHandlers(recorder);
          errors.markSettled();
          errors.setPendingReject(null);
          resolve({ blob: new Blob(chunks, { type: mimeType }), mimeType, durationMs });
        };
        timeout = setTimeout(() => {
          errors.fail(createRecordingError("Timed out stopping screen recording"));
          stopRecorderSafely(recorder);
        }, STOP_TIMEOUT_MS);
        try {
          recorder.stop();
        } catch (error) {
          errors.fail(createRecordingFailedError(error));
        }
      }
    });

  const stop = (): Promise<RecordingResult> => {
    if (stopPromise === null) {
      stopPromise =
        cancelPromise !== null
          ? Promise.reject(createRecordingCancelledError())
          : createStopPromise();
    }
    return stopPromise;
  };

  const cancel = (): Promise<void> => {
    if (cancelPromise === null) {
      cancelPromise = (async () => {
        if (stopPromise !== null) {
          await stopPromise.catch(() => {});
        } else {
          detachRecorderHandlers(recorder);
          errors.markSettled();
          stopRecorderSafely(recorder);
        }
      })();
    }
    return cancelPromise;
  };

  return { handleError: errors.handleError, stop, cancel };
}
