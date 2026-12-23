/**
 * Measures elapsed time for a single recording clip, excluding paused
 * intervals. Unlike RecordingClock it has no ticker or duration limit.
 */
export interface ElapsedStopwatch {
  pause(): void;
  resume(): void;
  getElapsedMs(): number;
}

/** Creates a stopwatch whose elapsed value is always at least 1 ms. */
export function createElapsedStopwatch(): ElapsedStopwatch {
  const startedAt = performance.now();
  let pausedAt: number | null = null;
  let pausedTotalMs = 0;

  return {
    pause() {
      if (pausedAt === null) pausedAt = performance.now();
    },
    resume() {
      if (pausedAt !== null) {
        pausedTotalMs += performance.now() - pausedAt;
        pausedAt = null;
      }
    },
    getElapsedMs() {
      const now = performance.now();
      let elapsed = now - startedAt - pausedTotalMs;
      if (pausedAt !== null) elapsed -= now - pausedAt;
      return Math.max(1, elapsed);
    },
  };
}
