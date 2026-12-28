import type { RecorderOptions } from "@src/recording/types";
import { invokeCallback } from "@src/support/callbacks";

/** Captures the first asynchronous encoder error and forwards it once. */
export function createEncoderErrorTracker(options: RecorderOptions): {
  report(error: unknown): void;
  getError(): Error | null;
  commit(): void;
} {
  let encoderError: Error | null = null;
  let committed = false;
  const forward = (error: Error) => invokeCallback(options.onError, error);
  const report = (error: unknown) => {
    const normalized = error instanceof Error ? error : new Error(String(error));
    if (encoderError === null) {
      encoderError = normalized;
      if (committed) forward(normalized);
    }
  };
  const commit = () => {
    if (!committed) {
      committed = true;
      if (encoderError !== null) forward(encoderError);
    }
  };
  return { report, getError: () => encoderError, commit };
}
