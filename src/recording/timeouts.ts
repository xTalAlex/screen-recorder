/** Upper bound for encoder loading, probing and output startup. */
export const START_TIMEOUT_MS = 10_000;
/** Upper bound for stopping, finalizing or cancelling an active recording. */
export const STOP_TIMEOUT_MS = 10_000;
/** Optional consumer hook that receives recoverable recorder warnings. */
export type WarningHandler = (message: string, error?: unknown) => void;
