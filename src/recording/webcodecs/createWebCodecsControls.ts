import type { ActiveRecording } from "@src/recording/types";
import { STOP_TIMEOUT_MS } from "@src/recording/timeouts";
import { cleanupSafely } from "@src/support/safeRun";
import { withTimeout } from "@src/support/withTimeout";
import type { WebCodecsControlDeps, WebCodecsControlState } from "@src/recording/webcodecs/types";
import {
  closeRecordingSources,
  stopWebCodecsRecording,
} from "@src/recording/webcodecs/webCodecsStop";

/** Creates stop, cancel, pause and resume controls for a WebCodecs recording. */
export function createWebCodecsControls(
  deps: WebCodecsControlDeps,
): Pick<ActiveRecording, "stop" | "cancel" | "pause" | "resume"> {
  const state: WebCodecsControlState = {
    stopPromise: null,
    cancelPromise: null,
    cancelled: false,
    paused: false,
  };
  const stop = () => stopWebCodecsRecording(deps, state);
  const cancel = (): Promise<void> => {
    if (state.cancelPromise === null) {
      state.cancelPromise = (async () => {
        if (state.stopPromise !== null) {
          await state.stopPromise.catch(() => {});
        } else {
          state.cancelled = true;
          closeRecordingSources(deps);
          await withTimeout(
            deps.output.cancel(),
            STOP_TIMEOUT_MS,
            "Timed out cancelling WebCodecs output",
          ).catch(() => {});
        }
      })();
    }
    return state.cancelPromise;
  };
  const pause = (): void => {
    if (!state.cancelled && state.stopPromise === null && !state.paused) {
      deps.videoSource.pause();
      try {
        deps.audioSource?.pause();
        deps.elapsed.pause();
        state.paused = true;
      } catch (error) {
        cleanupSafely(() => deps.audioSource?.resume());
        cleanupSafely(() => deps.videoSource.resume());
        throw error;
      }
    }
  };
  const resume = (): void => {
    if (!state.cancelled && state.stopPromise === null && state.paused) {
      deps.videoSource.resume();
      try {
        deps.audioSource?.resume();
        deps.elapsed.resume();
        state.paused = false;
      } catch (error) {
        cleanupSafely(() => deps.audioSource?.pause());
        cleanupSafely(() => deps.videoSource.pause());
        throw error;
      }
    }
  };
  return { stop, cancel, pause, resume };
}
