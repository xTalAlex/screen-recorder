import { reportError } from "@src/support/report";

/** Reports a failure returned asynchronously by a consumer callback. */
function reportAsyncFailure(result: unknown, report: (error: unknown) => void): void {
  if (result !== undefined) {
    void Promise.resolve(result).catch(report);
  }
}

/** Invokes a callback with a custom failure reporter. */
function invokeWithReporter<Args extends unknown[]>(
  callback: ((...args: Args) => void) | undefined,
  args: Args,
  report: (error: unknown) => void,
): void {
  if (callback) {
    try {
      reportAsyncFailure(callback(...args), report);
    } catch (error) {
      report(error);
    }
  }
}

/** Invokes a consumer callback without letting sync or async failures break the recorder. */
export function invokeCallback<Args extends unknown[]>(
  callback: ((...args: Args) => void) | undefined,
  ...args: Args
): void {
  invokeWithReporter(callback, args, (error) => reportError("Recorder callback failed", error));
}

/** Creates a callback invoker that reports only its first failure. */
export function createRepeatedCallback<Args extends unknown[]>(
  callback: ((...args: Args) => void) | undefined,
): (...args: Args) => void {
  let reported = false;
  const report = (error: unknown): void => {
    if (!reported) {
      reported = true;
      reportError("Recorder callback failed", error);
    }
  };
  return (...args) => invokeWithReporter(callback, args, report);
}
