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
import { createRecorderResultState } from "@src/recording/media-recorder/mediaRecorderResult";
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
  const result = createRecorderResultState();
  let stopPromise: Promise<RecordingResult> | null = null;
  let cancelPromise: Promise<void> | null = null;
  const errors = createRecorderErrorState(recorder, onError, result.fail, result.clearTimer);

  recorder.onstop = () => {
    if (!result.isFinished()) {
      result.clearTimer();
      detachRecorderHandlers(recorder);
      errors.markSettled();
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size === 0) {
        errors.fail(createRecordingError("Screen recording produced no data"));
      } else {
        result.finish({
          blob,
          mimeType,
          durationMs: Math.max(1, Math.round(elapsed.getElapsedMs())),
        });
      }
    }
  };

  const resolveStop = (): Promise<RecordingResult> => {
    if (!result.isFinished()) {
      const timer = setTimeout(() => {
        errors.fail(createRecordingError("Timed out stopping screen recording"));
        stopRecorderSafely(recorder);
      }, STOP_TIMEOUT_MS);
      result.setTimer(timer);
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch (error) {
        errors.fail(createRecordingFailedError(error));
      }
    }
    return result.promise;
  };

  const stop = (): Promise<RecordingResult> => {
    if (stopPromise === null) {
      if (cancelPromise !== null) {
        stopPromise = Promise.reject(createRecordingCancelledError());
      } else {
        const recorderError = errors.getError();
        stopPromise = recorderError === null ? resolveStop() : Promise.reject(recorderError);
      }
    }
    return stopPromise;
  };

  const cancel = (): Promise<void> => {
    if (cancelPromise === null) {
      cancelPromise = (async () => {
        if (stopPromise !== null) {
          await stopPromise.catch(() => {});
        } else {
          result.fail(createRecordingCancelledError());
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
