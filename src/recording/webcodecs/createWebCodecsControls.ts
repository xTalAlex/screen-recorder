import type { ActiveRecording } from "../types";
import type { WebCodecsControlDeps, WebCodecsControlState } from "./types";
import {
  closeRecordingSources,
  stopWebCodecsRecording,
} from "./webCodecsStop";

/** Creates stop, cancel, pause and resume controls for a WebCodecs recording. */
export function createWebCodecsControls(
  deps: WebCodecsControlDeps,
): Pick<ActiveRecording, "stop" | "cancel" | "pause" | "resume"> {
  const state: WebCodecsControlState = {
    stopPromise: null,
    cancelled: false,
    paused: false,
  };
  const stop = () => stopWebCodecsRecording(deps, state);
  const cancel = async () => {
    if (!state.cancelled) {
      state.cancelled = true;
      if (state.stopPromise === null) {
        closeRecordingSources(deps);
        await deps.output.cancel().catch(() => {});
      }
    }
  };
  const pause = (): void => {
    if (!state.cancelled && state.stopPromise === null && !state.paused) {
      state.paused = true;
      deps.elapsed.pause();
      deps.videoSource.pause();
      deps.audioSource?.pause();
    }
  };
  const resume = (): void => {
    if (!state.cancelled && state.stopPromise === null && state.paused) {
      state.paused = false;
      deps.elapsed.resume();
      deps.videoSource.resume();
      deps.audioSource?.resume();
    }
  };
  return { stop, cancel, pause, resume };
}
