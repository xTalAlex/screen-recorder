import { reportError } from "@src/support/report";

/** Invokes a consumer callback without letting its failure break the recorder. */
export function invokeCallback<Args extends unknown[]>(
  callback: ((...args: Args) => void) | undefined,
  ...args: Args
): void {
  if (callback) {
    try {
      callback(...args);
    } catch (error) {
      reportError("Recorder callback failed", error);
    }
  }
}
