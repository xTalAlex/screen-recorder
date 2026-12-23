import type {
  BufferTarget,
  MediaStreamAudioTrackSource,
  MediaStreamVideoTrackSource,
  Output,
} from "mediabunny";

import type { ElapsedStopwatch } from "../core/stopwatch";
import type { ActiveRecording, RecordingResult } from "../core/types";

/** Dependencies required to control a WebCodecs recording. */
export interface WebCodecsControlDeps {
  output: Output;
  target: BufferTarget;
  videoSource: MediaStreamVideoTrackSource;
  audioSource: MediaStreamAudioTrackSource | null;
  elapsed: ElapsedStopwatch;
  getError(): Error | null;
}

/** Creates stop, cancel, pause and resume controls for a WebCodecs recording. */
export function createWebCodecsControls(
  deps: WebCodecsControlDeps,
): Pick<ActiveRecording, "stop" | "cancel" | "pause" | "resume"> {
  const { output, target, videoSource, audioSource, elapsed, getError } = deps;
  let stopPromise: Promise<RecordingResult> | null = null;
  let cancelled = false;
  let paused = false;

  const closeSources = () => {
    videoSource.close();
    if (audioSource !== null) audioSource.close();
  };

  const stop = (): Promise<RecordingResult> => {
    if (cancelled) {
      if (stopPromise === null) {
        stopPromise = Promise.reject(
          new Error("Screen recording was cancelled"),
        );
      }
    } else if (stopPromise === null) {
      stopPromise = (async () => {
        const durationMs = Math.max(1, Math.round(elapsed.getElapsedMs()));
        closeSources();
        await output.finalize();
        const buffer = target.buffer;
        if (buffer === null || buffer.byteLength === 0) {
          throw new Error("Screen recording produced no data");
        }
        const mimeType = await output.getMimeType();
        const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
        const error = getError();
        if (error !== null) throw error;
        return { blob, mimeType, durationMs };
      })();
    }
    return stopPromise;
  };

  const cancel = async () => {
    if (!cancelled) {
      cancelled = true;
      if (stopPromise === null) {
        closeSources();
        await output.cancel().catch(() => {});
      }
    }
  };

  const pause = (): void => {
    if (!cancelled && stopPromise === null && !paused) {
      paused = true;
      elapsed.pause();
      videoSource.pause();
      audioSource?.pause();
    }
  };

  const resume = (): void => {
    if (!cancelled && stopPromise === null && paused) {
      paused = false;
      elapsed.resume();
      videoSource.resume();
      audioSource?.resume();
    }
  };

  return { stop, cancel, pause, resume };
}
