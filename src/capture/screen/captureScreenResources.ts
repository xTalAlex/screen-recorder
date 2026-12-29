import { createRecordingError } from "@src/errors";
import { reportWarning, type WarningHandler } from "@src/support/report";
import { cleanupSafely } from "@src/support/safeRun";

/** Stops every track and closes the mixer context, continuing past failures. */
export function releaseCaptureAudio(
  screenStream: MediaStream,
  micStream: MediaStream | null,
  context: AudioContext | null,
): void {
  screenStream.getTracks().forEach((track) => cleanupSafely(() => track.stop()));
  micStream?.getTracks().forEach((track) => cleanupSafely(() => track.stop()));
  if (context !== null) cleanupSafely(() => void context.close().catch(() => {}));
}

/** Drops a microphone stream whose audio tracks all stopped after acquisition. */
export function validateCapturedMicrophone(
  micStream: MediaStream | null,
  required: boolean,
  onWarning?: WarningHandler,
): MediaStream | null {
  let result = micStream;
  const live = micStream?.getAudioTracks().some((track) => track.readyState !== "ended") ?? false;
  if (micStream !== null && !live) {
    micStream.getTracks().forEach((track) => cleanupSafely(() => track.stop()));
    const error = createRecordingError("Required microphone track ended during capture");
    if (required) throw error;
    reportWarning(
      "Microphone track ended during capture; continuing without microphone audio",
      undefined,
      onWarning,
    );
    result = null;
  }
  return result;
}
