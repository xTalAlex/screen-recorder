import { createRecordingCancelledError, createRecordingFailedError } from "@src/errors";
import type { ActiveRecording, RecordingResult } from "@src/recording/types";
import type { MediaRecorderControlsDeps } from "@src/recording/media-recorder/types";
import { invokeCallback } from "@src/support/callbacks";
import { cleanupSafely } from "@src/support/safeRun";

/** Creates stop, cancel, pause and resume controls for MediaRecorder. */
export function createMediaRecorderControls(
  deps: MediaRecorderControlsDeps,
): Pick<ActiveRecording, "stop" | "cancel" | "pause" | "resume"> {
  const { recorder, chunks, mimeType, elapsed, onError } = deps;
  let stopPromise: Promise<RecordingResult> | null = null;
  let cancelPromise: Promise<void> | null = null;
  let recorderError: Error | null = null;
  let rejectPendingStop: ((error: Error) => void) | null = null;

  const handleError = (event: Event): void => {
    const cause = (event as { error?: unknown }).error;
    const error = createRecordingFailedError(cause);
    if (recorderError === null) {
      recorderError = error;
      invokeCallback(onError, error);
      if (rejectPendingStop !== null) rejectPendingStop(error);
    }
  };
  recorder.onerror = handleError;

  const detachHandlers = (): void => {
    recorder.ondataavailable = null;
    recorder.onstop = null;
    recorder.onerror = null;
  };

  const stopRecorderSafely = (): void => {
    if (recorder.state !== "inactive") cleanupSafely(() => recorder.stop());
  };

  const createStopPromise = (): Promise<RecordingResult> =>
    new Promise<RecordingResult>((resolve, reject) => {
      const durationMs = Math.max(1, Math.round(elapsed.getElapsedMs()));
      if (recorderError !== null) {
        stopRecorderSafely();
        reject(recorderError);
      } else {
        rejectPendingStop = (error) => {
          detachHandlers();
          reject(error);
        };
        recorder.onstop = () => {
          rejectPendingStop = null;
          resolve({ blob: new Blob(chunks, { type: mimeType }), mimeType, durationMs });
        };
        cleanupSafely(() => recorder.stop());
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
          detachHandlers();
          stopRecorderSafely();
        }
      })();
    }
    return cancelPromise;
  };

  const pause = (): void => {
    if (recorder.state === "recording") {
      elapsed.pause();
      recorder.pause();
    }
  };

  const resume = (): void => {
    if (recorder.state === "paused") {
      elapsed.resume();
      recorder.resume();
    }
  };

  return { stop, cancel, pause, resume };
}
