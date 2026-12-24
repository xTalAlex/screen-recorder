/** Stable error codes exposed by recorder APIs. */
export type RecorderErrorCode =
  "unsupported" | "permission-denied" | "cancelled" | "recording-failed";

/** Plain error object exposed by recorder APIs. */
export interface RecorderError {
  code: RecorderErrorCode;
  message: string;
  cause?: unknown;
}

/** Classifies raw errors into a stable recorder error code. */
export type RecorderErrorClassifier = (error: unknown) => RecorderErrorCode;
