import type {
  EncodedPacket,
  MediaStreamAudioTrackSource,
  MediaStreamVideoTrackSource,
  Output,
  OutputFormat,
} from "mediabunny";

import type { ScreenCapture } from "./capture";
import { getScaledVideoSize, pickEncoderPlan } from "./encoderPlan";
import type {
  ActiveRecording,
  RecorderOptions,
  RecordingResult,
} from "./pipeline";
import { AUTO_STOP_SIZE_RATIO, resolveRecorderSettings } from "./settings";

type Mediabunny = typeof import("mediabunny");

interface RecordingSources {
  videoSource: MediaStreamVideoTrackSource;
  audioSource: MediaStreamAudioTrackSource | null;
}

/** Builds an ActiveRecording backed by WebCodecs sources from mediabunny. */
export async function createWebCodecsRecording(
  capture: ScreenCapture,
  options: RecorderOptions = {},
): Promise<ActiveRecording | null> {
  const settings = resolveRecorderSettings(options.settings);
  const autoStopSizeBytes = Math.round(
    settings.sizeBudgetBytes * AUTO_STOP_SIZE_RATIO,
  );
  const mediabunny: Mediabunny = await import("mediabunny");
  const { width, height } = getScaledVideoSize(capture.videoTrack, settings);
  const hasAudio = capture.audioTrack !== null;
  const plan = await pickEncoderPlan(
    mediabunny,
    width,
    height,
    hasAudio,
    settings,
  );
  let recording: ActiveRecording | null = null;

  if (plan !== null) {
    const format: OutputFormat =
      plan.container === "webm"
        ? new mediabunny.WebMOutputFormat()
        : new mediabunny.Mp4OutputFormat();
    const target = new mediabunny.BufferTarget();
    const output: Output = new mediabunny.Output({ format, target });
    let encodedBytes = 0;
    let sizeLimitNotified = false;
    let recorderError: Error | null = null;
    const reportError = (error: unknown) => {
      const normalized =
        error instanceof Error ? error : new Error(String(error));
      if (recorderError === null) {
        recorderError = normalized;
        options.onError?.(normalized);
      }
    };
    const trackEncodedPacket = (packet: EncodedPacket) => {
      encodedBytes += packet.byteLength;
      if (!sizeLimitNotified && encodedBytes >= autoStopSizeBytes) {
        sizeLimitNotified = true;
        options.onSizeLimit?.();
      }
    };

    let sources: RecordingSources;
    try {
      const videoSource = new mediabunny.MediaStreamVideoTrackSource(
        capture.videoTrack as MediaStreamVideoTrack,
        {
          codec: plan.videoCodec,
          quality: new mediabunny.Quality({
            quality: "high",
            bitrateMode: "variable",
          }),
          keyFrameInterval: settings.videoKeyframeIntervalSeconds,
          transform: { width, height, fit: "fill" },
          onEncodedPacket: trackEncodedPacket,
        },
        { frameRate: settings.frameRateFps, timestampBase: "synced-zero" },
      );
      output.addVideoTrack(videoSource);

      let audioSource: MediaStreamAudioTrackSource | null = null;
      if (hasAudio && capture.audioTrack !== null && plan.audioCodec !== null) {
        audioSource = new mediabunny.MediaStreamAudioTrackSource(
          capture.audioTrack as MediaStreamAudioTrack,
          {
            codec: plan.audioCodec,
            quality: new mediabunny.Quality({
              bitrate: settings.audioBitrateBps,
            }),
            transform: { numberOfChannels: 1, sampleRate: 48000 },
            onEncodedPacket: trackEncodedPacket,
          },
          { timestampBase: "synced-zero" },
        );
        output.addAudioTrack(audioSource);
      }

      videoSource.errorPromise.catch(reportError);
      if (audioSource !== null) {
        audioSource.errorPromise.catch(reportError);
      }

      await output.start();
      sources = { videoSource, audioSource };
    } catch (error) {
      await output.cancel().catch(() => {});
      throw error;
    }

    const { videoSource, audioSource } = sources;
    const startTime = performance.now();
    let pausedAt: number | null = null;
    let pausedTotalMs = 0;
    const getElapsedMs = (): number => {
      const now = performance.now();
      let elapsed = now - startTime - pausedTotalMs;
      if (pausedAt !== null) elapsed -= now - pausedAt;
      return Math.max(1, elapsed);
    };
    let stopPromise: Promise<RecordingResult> | null = null;
    let cancelled = false;

    const closeSources = () => {
      videoSource.close();
      if (audioSource !== null) {
        audioSource.close();
      }
    };

    const stop = (): Promise<RecordingResult> => {
      if (cancelled) {
        if (stopPromise === null) {
          stopPromise = Promise.reject(
            new Error("Screen recording was cancelled"),
          );
        }
      } else if (stopPromise === null) {
        stopPromise = (async () => {
          const durationMs = Math.max(1, Math.round(getElapsedMs()));
          closeSources();
          await output.finalize();
          const buffer = target.buffer;
          if (buffer === null || buffer.byteLength === 0) {
            throw new Error("Screen recording produced no data");
          }
          const mimeType = await output.getMimeType();
          const blob = new Blob([buffer], { type: mimeType });
          if (recorderError !== null) {
            throw recorderError;
          }
          return { blob, mimeType, durationMs };
        })();
      }
      return stopPromise;
    };

    const cancel = async () => {
      if (!cancelled) {
        cancelled = true;
        if (stopPromise === null) {
          closeSources();
          await output.cancel().catch(() => {});
        }
      }
    };

    const pause = (): void => {
      if (!cancelled && stopPromise === null && pausedAt === null) {
        pausedAt = performance.now();
        videoSource.pause();
        audioSource?.pause();
      }
    };

    const resume = (): void => {
      if (!cancelled && stopPromise === null && pausedAt !== null) {
        pausedTotalMs += performance.now() - pausedAt;
        pausedAt = null;
        videoSource.resume();
        audioSource?.resume();
      }
    };

    recording = { mode: "webcodecs", stop, cancel, pause, resume };
  }

  return recording;
}
