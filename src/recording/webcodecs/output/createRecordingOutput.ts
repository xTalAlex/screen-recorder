import type { EncodedPacket } from "mediabunny";

import type { ScreenCapture } from "../../../capture/screen";
import type { EncoderPlan } from "../../../encoding";
import { createSizeLimitNotifier, getAutoStopSizeBytes } from "../../sizeLimit";
import { createEncoderErrorTracker } from "./encoderErrorTracker";
import { createMediabunnyOutput } from "./createMediabunnyOutput";
import { createRecordingSources } from "./sources";
import type { RecordingOutput, RecordingOutputOptions } from "../types";

type Mediabunny = typeof import("mediabunny");

/** Creates and starts a mediabunny output with tracked encoded bytes. */
export async function createRecordingOutput(
  mediabunny: Mediabunny,
  capture: ScreenCapture,
  plan: EncoderPlan,
  options: RecordingOutputOptions,
): Promise<RecordingOutput> {
  const { width, height, hasAudio, settings, recorderOptions } = options;
  const { output, target } = createMediabunnyOutput(mediabunny, plan);
  const notifySizeLimit = createSizeLimitNotifier(
    getAutoStopSizeBytes(settings),
    recorderOptions.onSizeLimit,
  );
  let encodedBytes = 0;
  const trackEncodedPacket = (packet: EncodedPacket) => {
    encodedBytes += packet.byteLength;
    notifySizeLimit(encodedBytes);
  };
  const encoderError = createEncoderErrorTracker(recorderOptions);
  const { videoSource, audioSource } = createRecordingSources(
    mediabunny,
    capture,
    plan,
    { width, height, hasAudio, settings },
    trackEncodedPacket,
  );
  output.addVideoTrack(videoSource);
  if (audioSource !== null) output.addAudioTrack(audioSource);
  videoSource.errorPromise.catch(encoderError.report);
  if (audioSource !== null) audioSource.errorPromise.catch(encoderError.report);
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
    getError: encoderError.getError,
  };
}
