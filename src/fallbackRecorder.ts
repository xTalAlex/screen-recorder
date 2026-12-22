import type { ScreenCapture } from "./capture";
import type {
  ActiveRecording,
  RecorderOptions,
  RecordingResult,
} from "./pipeline";
import { AUTO_STOP_SIZE_RATIO, resolveRecorderSettings } from "./settings";

/** Picks the best MIME type supported by MediaRecorder. */
function pickMediaRecorderMimeType(): string | null {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];
  let selected: string | null = null;

  if (typeof MediaRecorder !== "undefined") {
    for (const candidate of candidates) {
      if (selected === null && MediaRecorder.isTypeSupported(candidate)) {
        selected = candidate;
      }
    }
  }

  return selected;
}

/** Builds the MediaRecorder fallback for browsers without WebCodecs. */
export function createMediaRecorderRecording(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): ActiveRecording {
  const settings = resolveRecorderSettings(options.settings);
  const autoStopSizeBytes = Math.round(
    settings.sizeBudgetBytes * AUTO_STOP_SIZE_RATIO,
  );
  const mimeType = pickMediaRecorderMimeType();

  if (mimeType === null) {
    throw new Error("Screen recording is not supported by this browser");
  }

  const tracks = [capture.videoTrack];
  if (capture.audioTrack !== null) {
    tracks.push(capture.audioTrack);
  }
  const stream = new MediaStream(tracks);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: settings.fallbackVideoBitrateBps,
    audioBitsPerSecond: settings.audioBitrateBps,
  });
  const chunks: BlobPart[] = [];
  const startPerf = performance.now();
  let stopPromise: Promise<RecordingResult> | null = null;
  let sizeLimitNotified = false;
  let pausedAt: number | null = null;
  let pausedTotalMs = 0;
  const getElapsedMs = (): number => {
    const now = performance.now();
    let elapsed = now - startPerf - pausedTotalMs;
    if (pausedAt !== null) elapsed -= now - pausedAt;
    return Math.max(1, elapsed);
  };
  const estimatedBytesPerSecond =
    (settings.fallbackVideoBitrateBps + settings.audioBitrateBps) / 8;
  const sizeIntervalId = window.setInterval(() => {
    const estimatedBytes = (getElapsedMs() / 1000) * estimatedBytesPerSecond;
    if (!sizeLimitNotified && estimatedBytes >= autoStopSizeBytes) {
      sizeLimitNotified = true;
      options.onSizeLimit?.();
    }
  }, 1000);

  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };
  recorder.onerror = () => {
    options.onError?.(new Error("Screen recording failed"));
  };
  recorder.start(1000);

  const clearTimers = () => {
    window.clearInterval(sizeIntervalId);
  };

  const stop = (): Promise<RecordingResult> => {
    if (stopPromise === null) {
      stopPromise = new Promise((resolve, reject) => {
        const durationMs = Math.max(1, Math.round(getElapsedMs()));
        recorder.onstop = () => {
          clearTimers();
          resolve({
            blob: new Blob(chunks, { type: mimeType }),
            mimeType,
            durationMs,
          });
        };
        recorder.onerror = () => {
          clearTimers();
          reject(new Error("Screen recording failed"));
        };
        recorder.stop();
      });
    }
    return stopPromise;
  };

  const cancel = async () => {
    clearTimers();
    if (recorder.state !== "inactive") {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      recorder.stop();
    }
    stream.getTracks().forEach((track) => track.stop());
  };

  const pause = (): void => {
    if (recorder.state === "recording" && pausedAt === null) {
      pausedAt = performance.now();
      recorder.pause();
    }
  };

  const resume = (): void => {
    if (recorder.state === "paused" && pausedAt !== null) {
      pausedTotalMs += performance.now() - pausedAt;
      pausedAt = null;
      recorder.resume();
    }
  };

  return { mode: "mediarecorder", stop, cancel, pause, resume };
}
