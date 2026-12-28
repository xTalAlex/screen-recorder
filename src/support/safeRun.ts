/** Runs a synchronous action, reporting its failure without interrupting callers. */
export function runSafely(action: () => void, report: (error: unknown) => void): void {
  try {
    action();
  } catch (error) {
    report(error);
  }
}

/** Runs a cleanup action and ignores any failure so remaining cleanup still runs. */
export function cleanupSafely(action: () => void): void {
  runSafely(action, () => {});
}
