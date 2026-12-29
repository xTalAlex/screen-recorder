import { createRecordingCancelledError, createRecordingError } from "@src/errors";
import type { RecordingResult } from "@src/recording/types";
import type { WebCodecsControlDeps, WebCodecsControlState } from "@src/recording/webcodecs/types";
import { STOP_TIMEOUT_MS } from "@src/recording/timeouts";
import { cleanupSafely } from "@src/support/safeRun";
import { withTimeout } from "@src/support/withTimeout";

/** Closes the video and optional audio sources of a recording. */
export function closeRecordingSources(deps: WebCodecsControlDeps): void {
  const { audioSource } = deps;
  cleanupSafely(() => deps.videoSource.close());
  if (audioSource !== null) cleanupSafely(() => audioSource.close());
}

/** Stops or rejects a WebCodecs recording, caching the resulting promise. */
export function stopWebCodecsRecording(
  deps: WebCodecsControlDeps,
  state: WebCodecsControlState,
): Promise<RecordingResult> {
  let promise = state.stopPromise;
  if (promise === null) {
    promise = state.cancelled
      ? Promise.reject(createRecordingCancelledError())
      : (async () => {
          const durationMs = Math.max(1, Math.round(deps.elapsed.getElapsedMs()));
          closeRecordingSources(deps);
          await withTimeout(
            deps.output.finalize(),
            STOP_TIMEOUT_MS,
            "Timed out finalizing WebCodecs output",
          );
          const buffer = deps.target.buffer;
          if (buffer === null || buffer.byteLength === 0) {
            throw createRecordingError("Screen recording produced no data");
          }
          const mimeType = await withTimeout(
            deps.output.getMimeType(),
            STOP_TIMEOUT_MS,
            "Timed out reading WebCodecs MIME type",
          );
          const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
          const error = deps.getError();
          if (error !== null) throw error;
          return { blob, mimeType, durationMs };
        })();
    state.stopPromise = promise;
  }
  return promise;
}
