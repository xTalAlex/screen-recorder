export {
  createMissingVideoTrackError,
  isCaptureCancelled,
  isDeviceSelectionError,
  isPermissionDenied,
} from "@src/errors/capture";
export { getRecorderErrorCode, isRecorderError, toRecorderError } from "@src/errors/classify";
export type { RecorderError, RecorderErrorClassifier, RecorderErrorCode } from "@src/errors/types";
export { createUnsupportedBrowserError } from "@src/errors/unsupported";
export {
  createRecordingCancelledError,
  createRecordingError,
  createRecordingFailedError,
} from "@src/errors/recording";
