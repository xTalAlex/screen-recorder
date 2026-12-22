/** Tracks elapsed recording time for the session ticker, excluding pauses. */
export interface RecordingClock {
  start(): void;
  pause(): void;
  resume(): void;
  stop(): void;
  getElapsedMs(): number;
}

/** Creates a clock that ticks every 200ms and stops at the max duration. */
export function createRecordingClock(options: {
  maxDurationMs: number;
  onTick(ms: number): void;
  onMaxDuration(): void;
}): RecordingClock {
  let startPerf: number | null = null;
  let pauseStartPerf: number | null = null;
  let pausedTotalMs = 0;
  let timerId: number | null = null;

  function getElapsedMs(): number {
    let elapsed = 0;
    if (startPerf !== null) {
      const now = performance.now();
      elapsed = now - startPerf - pausedTotalMs;
      if (pauseStartPerf !== null) elapsed -= now - pauseStartPerf;
    }
    return Math.max(0, elapsed);
  }

  function clearTimer(): void {
    if (timerId !== null) window.clearInterval(timerId);
    timerId = null;
  }

  function tick(): void {
    if (startPerf !== null && pauseStartPerf === null) {
      const elapsed = Math.min(options.maxDurationMs, getElapsedMs());
      options.onTick(elapsed);
      if (elapsed >= options.maxDurationMs) options.onMaxDuration();
    }
  }

  return {
    start() {
      startPerf = performance.now();
      pauseStartPerf = null;
      pausedTotalMs = 0;
      options.onTick(0);
      clearTimer();
      timerId = window.setInterval(tick, 200);
    },
    pause() {
      if (pauseStartPerf === null) pauseStartPerf = performance.now();
    },
    resume() {
      if (pauseStartPerf !== null) {
        pausedTotalMs += performance.now() - pauseStartPerf;
        pauseStartPerf = null;
      }
    },
    stop() {
      clearTimer();
      startPerf = null;
    },
    getElapsedMs,
  };
}
