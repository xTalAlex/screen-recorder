import type { ScreenCapture } from "@src/capture/screen";
import { resolveRecorderSettings, type RecorderSettings } from "@src/settings";
import { createElapsedStopwatch } from "@src/clock";
import { createSizeLimitNotifier, getAutoStopSizeBytes } from "@src/recording/sizeLimit";
import type { ActiveRecording, RecorderOptions } from "@src/recording/types";
import { createMediaRecorderControls } from "@src/recording/media-recorder/createMediaRecorderControls";
import { pickMediaRecorderMimeType } from "@src/recording/pickMediaRecorderMimeType";
import { createRecordingFailedError } from "@src/errors";
import { cleanupSafely } from "@src/support/safeRun";

/** Builds MediaRecorder options with an optional preferred MIME type. */
function buildOptions(mimeType: string | null, settings: RecorderSettings): MediaRecorderOptions {
  const options: MediaRecorderOptions = {
    videoBitsPerSecond: settings.fallbackVideoBitrateBps,
    audioBitsPerSecond: settings.audioBitrateBps,
  };
  if (mimeType !== null) options.mimeType = mimeType;
  return options;
}

/** Constructs a MediaRecorder, retrying with browser defaults when needed. */
function createRecorder(
  stream: MediaStream,
  preferred: string | null,
  settings: RecorderSettings,
): MediaRecorder {
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, buildOptions(preferred, settings));
  } catch (error) {
    try {
      recorder = new MediaRecorder(stream, buildOptions(null, settings));
    } catch {
      throw createRecordingFailedError(error);
    }
  }
  return recorder;
}

/** Builds the MediaRecorder fallback for browsers without WebCodecs. */
export function createMediaRecorderRecording(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): ActiveRecording {
  const settings = resolveRecorderSettings(options.settings);
  const hasAudio = capture.audioTrack !== null;
  const preferred = pickMediaRecorderMimeType(hasAudio);
  const tracks =
    hasAudio && capture.audioTrack !== null
      ? [capture.videoTrack, capture.audioTrack]
      : [capture.videoTrack];
  const stream = new MediaStream(tracks);
  const recorder = createRecorder(stream, preferred, settings);
  const mimeType = recorder.mimeType || preferred || "video/webm";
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
  const controls = createMediaRecorderControls({
    recorder,
    chunks,
    mimeType,
    elapsed,
    onError: options.onError,
  });
  try {
    recorder.start(1000);
  } catch (error) {
    cleanupSafely(() => {
      recorder.ondataavailable = null;
      recorder.onerror = null;
    });
    throw createRecordingFailedError(error);
  }
  return { mode: "mediarecorder", ...controls };
}
