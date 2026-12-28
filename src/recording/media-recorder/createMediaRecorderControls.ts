import { createRecordingFailedError } from "@src/errors";
import type { ActiveRecording, RecordingResult } from "@src/recording/types";
import type { MediaRecorderControlsDeps } from "@src/recording/media-recorder/types";

/** Creates stop, cancel, pause and resume controls for MediaRecorder. */
export function createMediaRecorderControls(
  deps: MediaRecorderControlsDeps,
): Pick<ActiveRecording, "stop" | "cancel" | "pause" | "resume"> {
  const { recorder, stream, chunks, mimeType, elapsed } = deps;
  let stopPromise: Promise<RecordingResult> | null = null;
  const stop = (): Promise<RecordingResult> => {
    if (stopPromise === null) {
      stopPromise = new Promise((resolve, reject) => {
        const durationMs = Math.max(1, Math.round(elapsed.getElapsedMs()));
        recorder.onstop = () => {
          resolve({
            blob: new Blob(chunks, { type: mimeType }),
            mimeType,
            durationMs,
          });
        };
        recorder.onerror = (event) => {
          const cause = (event as { error?: unknown }).error;
          reject(createRecordingFailedError(cause));
        };
        recorder.stop();
      });
    }
    return stopPromise;
  };
  const cancel = async () => {
    if (recorder.state !== "inactive") {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      recorder.stop();
    }
    stream.getTracks().forEach((track) => track.stop());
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
