import { reportError } from "@src/support/report";

/** Schedules an action after the current stack, isolating its failures. */
export function deferAction(action: () => void): void {
  void Promise.resolve().then(() => {
    try {
      action();
    } catch (error) {
      reportError("Deferred recorder action failed", error);
    }
  });
}
