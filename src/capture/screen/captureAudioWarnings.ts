import { reportWarning } from "@src/support/report";
import type { WarningHandler } from "@src/support/types";

/** Reports audio tracks that ended before mixing and were discarded. */
export function reportDiscardedAudioTracks(onWarning?: WarningHandler): void {
  reportWarning(
    "discarded-audio-tracks",
    "Discarded audio tracks that ended during capture",
    undefined,
    onWarning,
  );
}

/** Reports that system audio was expected but capture returned microphone audio only. */
export function reportMissingSystemAudio(onWarning?: WarningHandler): void {
  reportWarning(
    "system-audio-unavailable",
    "Screen audio is unavailable; recording microphone audio only",
    undefined,
    onWarning,
  );
}

/** Reports audio tracks lost after capture, prioritizing optional microphone loss. */
export function reportEndedAudioTracks(
  optionalMicLost: boolean,
  lostDuringResume: boolean,
  onWarning?: WarningHandler,
): void {
  if (optionalMicLost) {
    reportWarning(
      "microphone-ended",
      "Microphone track ended during capture; continuing without microphone audio",
      undefined,
      onWarning,
    );
  } else if (lostDuringResume) {
    reportWarning(
      "audio-ended-during-resume",
      "Audio tracks ended while resuming audio context",
      undefined,
      onWarning,
    );
  }
}

/** Reports a recording that ended without any live audio track. */
export function reportSilentRecording(message: string, onWarning?: WarningHandler): void {
  reportWarning("silent-recording", message, undefined, onWarning);
}
