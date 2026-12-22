/** Tracks recording elapsed time. */
export interface RecordingClock {
  start(): void;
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
  let timerId: number | null = null;

  function getElapsedMs(): number {
    let elapsed = 0;
    if (startPerf !== null) {
      elapsed = performance.now() - startPerf;
    }
    return Math.max(0, elapsed);
  }

  function clearTimer(): void {
    if (timerId !== null) window.clearInterval(timerId);
    timerId = null;
  }

  function tick(): void {
    if (startPerf !== null) {
      const elapsed = Math.min(options.maxDurationMs, getElapsedMs());
      options.onTick(elapsed);
      if (elapsed >= options.maxDurationMs) options.onMaxDuration();
    }
  }

  return {
    start() {
      startPerf = performance.now();
      options.onTick(0);
      clearTimer();
      timerId = window.setInterval(tick, 200);
    },
    stop() {
      clearTimer();
      startPerf = null;
    },
    getElapsedMs,
  };
}
