/** Stable codes for recoverable recorder warnings and fallbacks. */
export type RecorderWarningCode =
  | "system-audio-unavailable"
  | "discarded-audio-tracks"
  | "microphone-ended"
  | "audio-ended-during-resume"
  | "audio-context-resume-failed"
  | "silent-recording"
  | "mixer-fallback"
  | "microphone-fallback"
  | "audio-ended-before-fallback"
  | "media-recorder-fallback";

/** Plain warning object delivered to warning handlers and diagnostics. */
export interface RecorderWarning {
  code: RecorderWarningCode;
  message: string;
  cause?: unknown;
}

/** Optional consumer hook that receives recoverable recorder warnings. */
export type WarningHandler = (warning: RecorderWarning) => void;

/** Consumer hooks that replace the default console diagnostics. */
export interface DiagnosticHandlers {
  error?: (message: string, error: unknown) => void;
  warning?: WarningHandler;
}
