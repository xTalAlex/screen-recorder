export { isRecordingSupported } from "@src/support/capabilities";
export { invokeCallback } from "@src/support/callbacks";
export { configureDiagnostics, resetDiagnostics } from "@src/support/diagnostics";
export { cleanupSafely, runSafely } from "@src/support/safeRun";
export { reportError, reportWarning } from "@src/support/report";
export type {
  DiagnosticHandlers,
  RecorderWarning,
  RecorderWarningCode,
  WarningHandler,
} from "@src/support/types";
