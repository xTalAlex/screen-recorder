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
