import { AUTO_STOP_SIZE_RATIO, type RecorderSettings } from "../../settings";

/** Computes the encoded byte threshold that triggers an automatic stop. */
export function getAutoStopSizeBytes(settings: RecorderSettings): number {
  return Math.round(settings.sizeBudgetBytes * AUTO_STOP_SIZE_RATIO);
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
      onLimit?.();
    }
  };
}
