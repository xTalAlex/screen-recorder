import { AUTO_STOP_SIZE_RATIO, type RecorderSettings } from "@src/settings";
import { invokeCallback } from "@src/support/callbacks";

/** Computes the encoded byte threshold that triggers an automatic stop. */
export function getAutoStopSizeBytes(settings: RecorderSettings): number {
  return Math.max(1, Math.round(settings.sizeBudgetBytes * AUTO_STOP_SIZE_RATIO));
}

/** Returns a callback that invokes `onLimit` once when bytes reach the limit. */
export function createSizeLimitNotifier(
  limitBytes: number,
  onLimit?: () => void,
): (bytes: number) => void {
  let notified = false;
  return (bytes) => {
    if (!notified && bytes >= limitBytes) {
      notified = true;
      invokeCallback(onLimit);
    }
  };
}

/** Defers size-limit notifications until the recording has been committed. */
export function createDeferredSizeLimitNotifier(
  limitBytes: number,
  onLimit?: () => void,
): { track(bytes: number): void; commit(): void } {
  let committed = false;
  let reached = false;
  const notify = createSizeLimitNotifier(limitBytes, () => {
    if (committed) {
      invokeCallback(onLimit);
    } else {
      reached = true;
    }
  });
  return {
    track: notify,
    commit() {
      if (!committed) {
        committed = true;
        if (reached) invokeCallback(onLimit);
      }
    },
  };
}
