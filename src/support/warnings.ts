import type { RecorderWarning, RecorderWarningCode } from "@src/support/types";

/** Creates a structured warning, omitting an absent cause. */
function createWarning(
  code: RecorderWarningCode,
  message: string,
  cause?: unknown,
): RecorderWarning {
  return cause === undefined ? { code, message } : { code, message, cause };
}

/** Factories that build every supported recorder warning keyed by code. */
export const RECORDER_WARNING_FACTORIES = {
  "system-audio-unavailable": () =>
    createWarning(
      "system-audio-unavailable",
      "Screen audio is unavailable; recording microphone audio only",
    ),
  "discarded-audio-tracks": () =>
    createWarning("discarded-audio-tracks", "Discarded audio tracks that ended during capture"),
  "microphone-ended": () =>
    createWarning(
      "microphone-ended",
      "Microphone track ended during capture; continuing without microphone audio",
    ),
  "audio-ended-during-resume": () =>
    createWarning("audio-ended-during-resume", "Audio tracks ended while resuming audio context"),
  "audio-context-resume-failed": (cause: unknown) =>
    createWarning(
      "audio-context-resume-failed",
      "Audio context could not resume; recording may be silent",
      cause,
    ),
  "silent-recording": (microphoneEnabled: boolean) =>
    createWarning(
      "silent-recording",
      microphoneEnabled
        ? "Screen recording has no audio; the recording will be silent"
        : "Screen recording has no audio and microphone capture is disabled; the recording will be silent",
    ),
  "mixer-fallback": (droppedTracks: number, cause: unknown) =>
    createWarning(
      "mixer-fallback",
      `Failed to mix audio tracks; using only the first audio track and dropping ${droppedTracks} track(s)`,
      cause,
    ),
  "microphone-fallback": (cause: unknown) =>
    createWarning(
      "microphone-fallback",
      "Selected microphone is unavailable; using the default microphone",
      cause,
    ),
  "audio-ended-before-fallback": () =>
    createWarning(
      "audio-ended-before-fallback",
      "Audio track ended before MediaRecorder fallback; continuing video-only",
    ),
  "media-recorder-fallback": (reason: string, cause: unknown) =>
    createWarning(
      "media-recorder-fallback",
      `${reason}; using MediaRecorder fallback without resolution scaling, frame-rate encoding or keyframe settings`,
      cause,
    ),
} as const satisfies Record<RecorderWarningCode, (...args: never[]) => RecorderWarning>;

/** Runtime list of every supported warning code. */
export const RECORDER_WARNING_CODES = Object.keys(
  RECORDER_WARNING_FACTORIES,
) as RecorderWarningCode[];

const WARNING_CODE_SET = new Set<string>(RECORDER_WARNING_CODES);

/** Checks whether a value is a supported recorder warning code. */
export function isRecorderWarningCode(value: unknown): value is RecorderWarningCode {
  return typeof value === "string" && WARNING_CODE_SET.has(value);
}
