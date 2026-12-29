import type { ActiveRecording } from "@src/recording/types";
import type { MediaRecorderControlsDeps } from "@src/recording/media-recorder/types";
import { createMediaRecorderStop } from "@src/recording/media-recorder/mediaRecorderStop";

/** Creates stop, cancel, pause and resume controls for MediaRecorder. */
export function createMediaRecorderControls(
  deps: MediaRecorderControlsDeps,
): Pick<ActiveRecording, "stop" | "cancel" | "pause" | "resume"> {
  const { recorder, elapsed } = deps;
  const stopControls = createMediaRecorderStop(deps);
  recorder.onerror = stopControls.handleError;

  const pause = (): void => {
    if (recorder.state === "recording") {
      recorder.pause();
      elapsed.pause();
    }
  };

  const resume = (): void => {
    if (recorder.state === "paused") {
      recorder.resume();
      elapsed.resume();
    }
  };

  return {
    stop: stopControls.stop,
    cancel: stopControls.cancel,
    pause,
    resume,
  };
}
