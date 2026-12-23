/** Computes elapsed time excluding paused intervals. */
export function computeElapsedMs(
  startedAt: number | null,
  pausedAt: number | null,
  pausedTotalMs: number,
): number {
  let elapsed = 0;
  if (startedAt !== null) {
    const now = performance.now();
    elapsed = now - startedAt - pausedTotalMs;
    if (pausedAt !== null) elapsed -= now - pausedAt;
  }
  return Math.max(0, elapsed);
}
