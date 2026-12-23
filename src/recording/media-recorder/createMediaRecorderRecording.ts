import type { ScreenCapture } from "../../capture/screen";
import { resolveRecorderSettings } from "../../settings";
import { createElapsedStopwatch } from "../../clock";
import { createSizeLimitNotifier, getAutoStopSizeBytes } from "../sizeLimit";
import type { ActiveRecording, RecorderOptions } from "../types";
import { createMediaRecorderControls } from "./createMediaRecorderControls";
import { pickMediaRecorderMimeType } from "../pickMediaRecorderMimeType";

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

  const controls = createMediaRecorderControls({
    recorder,
    stream,
    chunks,
    mimeType,
    elapsed,
  });
  return { mode: "mediarecorder", ...controls };
}
