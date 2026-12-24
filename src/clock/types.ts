/** Tracks elapsed recording time for the session ticker, excluding pauses. */
export interface RecordingClock {
  start(): void;
  pause(): void;
  resume(): void;
  stop(): void;
  getElapsedMs(): number;
}

/**
 * Measures elapsed time for a single recording clip, excluding paused
 * intervals. Unlike RecordingClock it has no ticker or duration limit.
 */
export interface ElapsedStopwatch {
  pause(): void;
  resume(): void;
  getElapsedMs(): number;
}
