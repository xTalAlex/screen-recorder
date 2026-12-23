/** Tracks elapsed recording time for the session ticker, excluding pauses. */
export interface RecordingClock {
  start(): void;
  pause(): void;
  resume(): void;
  stop(): void;
  getElapsedMs(): number;
}
