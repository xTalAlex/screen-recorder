import type { EncodedPacket } from "mediabunny";

import type { ScreenCapture } from "@src/capture/screen";
import type { EncoderPlan } from "@src/encoding";
import { createDeferredSizeLimitNotifier, getAutoStopSizeBytes } from "@src/recording/sizeLimit";
import { START_TIMEOUT_MS } from "@src/recording/timeouts";
import { createEncoderErrorTracker } from "@src/recording/webcodecs/output/encoderErrorTracker";
import { createMediabunnyOutput } from "@src/recording/webcodecs/output/createMediabunnyOutput";
import { createRecordingSources } from "@src/recording/webcodecs/output/sources";
import type { RecordingOutput, RecordingOutputOptions } from "@src/recording/webcodecs/types";
import { cleanupSafely } from "@src/support/safeRun";
import { withTimeout } from "@src/support/withTimeout";

type Mediabunny = typeof import("mediabunny");

/** Closes sources and cancels the output after a failed startup. */
async function cancelOutput(
  output: { cancel(): Promise<void> },
  videoSource: { close(): void } | null,
  audioSource: { close(): void } | null,
  timeoutMs: number,
): Promise<void> {
  if (videoSource !== null) cleanupSafely(() => videoSource.close());
  if (audioSource !== null) cleanupSafely(() => audioSource.close());
  await withTimeout(output.cancel(), timeoutMs, "Timed out cancelling WebCodecs output").catch(
    () => {},
  );
}

/** Creates and starts a mediabunny output with tracked encoded bytes. */
export async function createRecordingOutput(
  mediabunny: Mediabunny,
  capture: ScreenCapture,
  plan: EncoderPlan,
  options: RecordingOutputOptions,
): Promise<RecordingOutput> {
  const { width, height, hasAudio, settings, recorderOptions } = options;
  const startTimeoutMs = options.startTimeoutMs ?? START_TIMEOUT_MS;
  const deadline = Date.now() + startTimeoutMs;
  const { output, target } = createMediabunnyOutput(mediabunny, plan);
  const sizeLimit = createDeferredSizeLimitNotifier(
    getAutoStopSizeBytes(settings),
    recorderOptions.onSizeLimit,
  );
  let encodedBytes = 0;
  const trackEncodedPacket = (packet: EncodedPacket) => {
    encodedBytes += packet.byteLength;
    sizeLimit.track(encodedBytes);
  };
  const encoderError = createEncoderErrorTracker(recorderOptions);
  let videoSource: RecordingOutput["videoSource"] | null = null;
  let audioSource: RecordingOutput["audioSource"] = null;
  let recordingOutput: RecordingOutput;
  try {
    const sources = createRecordingSources(
      mediabunny,
      capture,
      plan,
      { width, height, hasAudio, settings },
      trackEncodedPacket,
    );
    videoSource = sources.videoSource;
    audioSource = sources.audioSource;
    videoSource.errorPromise.catch(encoderError.report);
    if (audioSource !== null) audioSource.errorPromise.catch(encoderError.report);
    output.addVideoTrack(videoSource);
    if (audioSource !== null) output.addAudioTrack(audioSource);
    await withTimeout(
      output.start(),
      Math.max(0, deadline - Date.now()),
      "Timed out starting WebCodecs output",
    );
    const startError = encoderError.getError();
    if (startError !== null) throw startError;
    sizeLimit.commit();
    encoderError.commit();
    recordingOutput = {
      output,
      target,
      videoSource,
      audioSource,
      getError: encoderError.getError,
    };
  } catch (error) {
    await cancelOutput(output, videoSource, audioSource, Math.max(0, deadline - Date.now()));
    throw error;
  }
  return recordingOutput;
}
