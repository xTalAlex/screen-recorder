/** Invokes a failure reporter without letting the reporter itself throw. */
function reportSafely(report: (error: unknown) => void, error: unknown): void {
  try {
    report(error);
  } catch {
    // Reporting must not break cleanup or notification loops.
  }
}

/** Runs a sync or async action, reporting failures without interrupting callers. */
export function runSafely(action: () => void, report: (error: unknown) => void): void {
  try {
    const result = action() as unknown;
    if (result !== undefined) {
      void Promise.resolve(result).catch((error) => reportSafely(report, error));
    }
  } catch (error) {
    reportSafely(report, error);
  }
}

/** Runs a cleanup action and ignores any failure so remaining cleanup still runs. */
export function cleanupSafely(action: () => void): void {
  runSafely(action, () => {});
}
