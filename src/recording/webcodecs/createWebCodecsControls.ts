import type { ActiveRecording } from "@src/recording/types";
import { STOP_TIMEOUT_MS } from "@src/recording/timeouts";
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
      state.paused = true;
      deps.videoSource.pause();
      deps.audioSource?.pause();
      deps.elapsed.pause();
    }
  };
  const resume = (): void => {
    if (!state.cancelled && state.stopPromise === null && state.paused) {
      state.paused = false;
      deps.videoSource.resume();
      deps.audioSource?.resume();
      deps.elapsed.resume();
    }
  };
  return { stop, cancel, pause, resume };
}
