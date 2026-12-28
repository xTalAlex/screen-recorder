import { createRecordingCancelledError, createRecordingError } from "@src/errors";
import type { RecordingResult } from "@src/recording/types";
import type { WebCodecsControlDeps, WebCodecsControlState } from "@src/recording/webcodecs/types";
import { cleanupSafely } from "@src/support/safeRun";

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
          await deps.output.finalize();
          const buffer = deps.target.buffer;
          if (buffer === null || buffer.byteLength === 0) {
            throw createRecordingError("Screen recording produced no data");
          }
          const mimeType = await deps.output.getMimeType();
          const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
          const error = deps.getError();
          if (error !== null) throw error;
          return { blob, mimeType, durationMs };
        })();
    state.stopPromise = promise;
  }
  return promise;
}
