import { reportWarning } from "@src/support/report";
import type { WarningHandler } from "@src/support/types";
import { RECORDER_WARNING_FACTORIES } from "@src/support/warnings";

/** Reports audio tracks that ended before mixing and were discarded. */
export function reportDiscardedAudioTracks(onWarning?: WarningHandler): void {
  reportWarning(RECORDER_WARNING_FACTORIES["discarded-audio-tracks"](), onWarning);
}

/** Reports that system audio was expected but capture returned microphone audio only. */
export function reportMissingSystemAudio(onWarning?: WarningHandler): void {
  reportWarning(RECORDER_WARNING_FACTORIES["system-audio-unavailable"](), onWarning);
}

/** Reports audio tracks lost after capture, prioritizing optional microphone loss. */
export function reportEndedAudioTracks(
  optionalMicLost: boolean,
  lostDuringResume: boolean,
  onWarning?: WarningHandler,
): void {
  if (optionalMicLost) {
    reportWarning(RECORDER_WARNING_FACTORIES["microphone-ended"](), onWarning);
  } else if (lostDuringResume) {
    reportWarning(RECORDER_WARNING_FACTORIES["audio-ended-during-resume"](), onWarning);
  }
}

/** Reports a recording that ended without any live audio track. */
export function reportSilentRecording(
  microphoneEnabled: boolean,
  onWarning?: WarningHandler,
): void {
  reportWarning(RECORDER_WARNING_FACTORIES["silent-recording"](microphoneEnabled), onWarning);
}
