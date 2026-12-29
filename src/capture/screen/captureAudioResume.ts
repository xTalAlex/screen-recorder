import { reportWarning } from "@src/support/report";
import type { WarningHandler } from "@src/support/types";
import { withTimeout } from "@src/support/withTimeout";

/** Upper bound for resuming an audio context before warning about silence. */
export const AUDIO_RESUME_TIMEOUT_MS = 3_000;

/** Resumes the mixer context with a timeout and warns when audio may stay silent. */
export async function resumeAudioContext(
  context: AudioContext | null,
  onWarning?: WarningHandler,
): Promise<void> {
  if (context !== null) {
    const resuming = Promise.resolve().then(() => context.resume());
    await withTimeout(resuming, AUDIO_RESUME_TIMEOUT_MS, "Timed out resuming audio context").catch(
      (error) => {
        reportWarning(
          "audio-context-resume-failed",
          "Audio context could not resume; recording may be silent",
          error,
          onWarning,
        );
      },
    );
  }
}

/** Chooses the warning text for a recording without any audio track. */
export function silentRecordingMessage(microphoneEnabled: boolean): string {
  return microphoneEnabled
    ? "Screen recording has no audio; the recording will be silent"
    : "Screen recording has no audio and microphone capture is disabled; the recording will be silent";
}
