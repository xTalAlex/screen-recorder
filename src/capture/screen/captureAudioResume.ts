import { reportWarning } from "@src/support/report";
import type { WarningHandler } from "@src/support/types";
import { RECORDER_WARNING_FACTORIES } from "@src/support/warnings";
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
        reportWarning(RECORDER_WARNING_FACTORIES["audio-context-resume-failed"](error), onWarning);
      },
    );
  }
}
