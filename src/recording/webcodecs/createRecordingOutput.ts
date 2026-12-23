import type {
  BufferTarget,
  EncodedPacket,
  MediaStreamAudioTrackSource,
  MediaStreamVideoTrackSource,
  Output,
  OutputFormat,
} from "mediabunny";

import type { ScreenCapture } from "../../capture";
import type { EncoderPlan } from "../../encoding";
import type { RecorderSettings } from "../../settings";
import { createSizeLimitNotifier, getAutoStopSizeBytes } from "../core/sizeLimit";
import type { RecorderOptions } from "../core/types";
import { createRecordingSources } from "./sources";

type Mediabunny = typeof import("mediabunny");

/** Active mediabunny output and sources plus any asynchronous encoder error. */
export interface RecordingOutput {
  output: Output;
  target: BufferTarget;
  videoSource: MediaStreamVideoTrackSource;
  audioSource: MediaStreamAudioTrackSource | null;
  getError(): Error | null;
}

/** Options for creating the mediabunny output and track sources. */
export interface RecordingOutputOptions {
  width: number;
  height: number;
  hasAudio: boolean;
  settings: RecorderSettings;
  recorderOptions: RecorderOptions;
}

/** Creates and starts a mediabunny output with tracked encoded bytes. */
export async function createRecordingOutput(
  mediabunny: Mediabunny,
  capture: ScreenCapture,
  plan: EncoderPlan,
  options: RecordingOutputOptions,
): Promise<RecordingOutput> {
  const { width, height, hasAudio, settings, recorderOptions } = options;
  const format: OutputFormat =
    plan.container === "webm"
      ? new mediabunny.WebMOutputFormat()
      : new mediabunny.Mp4OutputFormat();
  const target = new mediabunny.BufferTarget();
  const output = new mediabunny.Output({ format, target });
  const notifySizeLimit = createSizeLimitNotifier(
    getAutoStopSizeBytes(settings),
    recorderOptions.onSizeLimit,
  );
  let encodedBytes = 0;
  const trackEncodedPacket = (packet: EncodedPacket) => {
    encodedBytes += packet.byteLength;
    notifySizeLimit(encodedBytes);
  };
  let encoderError: Error | null = null;
  const reportError = (error: unknown) => {
    const normalized = error instanceof Error ? error : new Error(String(error));
    if (encoderError === null) {
      encoderError = normalized;
      recorderOptions.onError?.(normalized);
    }
  };

  const { videoSource, audioSource } = createRecordingSources(
    mediabunny,
    capture,
    plan,
    { width, height, hasAudio, settings },
    trackEncodedPacket,
  );
  output.addVideoTrack(videoSource);
  if (audioSource !== null) output.addAudioTrack(audioSource);

  videoSource.errorPromise.catch(reportError);
  if (audioSource !== null) audioSource.errorPromise.catch(reportError);

  try {
    await output.start();
  } catch (error) {
    await output.cancel().catch(() => {});
    throw error;
  }

  return {
    output,
    target,
    videoSource,
    audioSource,
    getError: () => encoderError,
  };
}
