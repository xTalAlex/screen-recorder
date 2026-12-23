import type { ScreenCapture } from "../../capture";
import { resolveRecorderSettings } from "../../settings";
import { createElapsedStopwatch } from "../core/stopwatch";
import { createSizeLimitNotifier, getAutoStopSizeBytes } from "../core/sizeLimit";
import type { ActiveRecording, RecorderOptions, RecordingResult } from "../core/types";
import { pickMediaRecorderMimeType } from "./pickMediaRecorderMimeType";

/** Builds the MediaRecorder fallback for browsers without WebCodecs. */
export function createMediaRecorderRecording(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): ActiveRecording {
  const settings = resolveRecorderSettings(options.settings);
  const mimeType = pickMediaRecorderMimeType();
  if (mimeType === null) {
    throw new Error("Screen recording is not supported by this browser");
  }

  const tracks =
    capture.audioTrack === null
      ? [capture.videoTrack]
      : [capture.videoTrack, capture.audioTrack];
  const stream = new MediaStream(tracks);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: settings.fallbackVideoBitrateBps,
    audioBitsPerSecond: settings.audioBitrateBps,
  });
  const chunks: BlobPart[] = [];
  const elapsed = createElapsedStopwatch();
  const notifySizeLimit = createSizeLimitNotifier(
    getAutoStopSizeBytes(settings),
    options.onSizeLimit,
  );
  let encodedBytes = 0;
  let stopPromise: Promise<RecordingResult> | null = null;

  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
      encodedBytes += event.data.size;
      notifySizeLimit(encodedBytes);
    }
  };
  recorder.onerror = () => {
    options.onError?.(new Error("Screen recording failed"));
  };
  recorder.start(1000);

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
        recorder.onerror = () => {
          reject(new Error("Screen recording failed"));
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

  return { mode: "mediarecorder", stop, cancel, pause, resume };
}
