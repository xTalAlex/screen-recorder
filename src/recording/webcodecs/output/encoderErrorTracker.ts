import type { RecorderOptions } from "@src/recording/types";

/** Captures the first asynchronous encoder error and forwards it once. */
export function createEncoderErrorTracker(options: RecorderOptions): {
  report(error: unknown): void;
  getError(): Error | null;
} {
  let encoderError: Error | null = null;
  const report = (error: unknown) => {
    const normalized = error instanceof Error ? error : new Error(String(error));
    if (encoderError === null) {
      encoderError = normalized;
      options.onError?.(normalized);
    }
  };
  return { report, getError: () => encoderError };
}
