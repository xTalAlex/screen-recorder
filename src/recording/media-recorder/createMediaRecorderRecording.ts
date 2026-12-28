import type { ScreenCapture } from "@src/capture/screen";
import { resolveRecorderSettings } from "@src/settings";
import { createElapsedStopwatch } from "@src/clock";
import { createSizeLimitNotifier, getAutoStopSizeBytes } from "@src/recording/sizeLimit";
import type { ActiveRecording, RecorderOptions } from "@src/recording/types";
import { createMediaRecorderControls } from "@src/recording/media-recorder/createMediaRecorderControls";
import { pickMediaRecorderMimeType } from "@src/recording/pickMediaRecorderMimeType";
import { createRecordingFailedError, createUnsupportedBrowserError } from "@src/errors";

/** Builds the MediaRecorder fallback for browsers without WebCodecs. */
export function createMediaRecorderRecording(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): ActiveRecording {
  const settings = resolveRecorderSettings(options.settings);
  const mimeType = pickMediaRecorderMimeType();
  if (mimeType === null) {
    throw createUnsupportedBrowserError("Screen recording is not supported by this browser");
  }

  const tracks =
    capture.audioTrack === null ? [capture.videoTrack] : [capture.videoTrack, capture.audioTrack];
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
  recorder.onerror = (event) => {
    const cause = (event as { error?: unknown }).error;
    options.onError?.(createRecordingFailedError(cause));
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
