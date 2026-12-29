import type { RecordingResult } from "@src/recording/types";

/** Shared settled result promise and timeout handle for a MediaRecorder. */
export interface RecorderResultState {
  promise: Promise<RecordingResult>;
  isFinished(): boolean;
  finish(result: RecordingResult): void;
  fail(error: Error): void;
  clearTimer(): void;
  setTimer(timer: ReturnType<typeof setTimeout> | null): void;
}

/** Creates a result promise that settles at most once and swallows late rejections. */
export function createRecorderResultState(): RecorderResultState {
  let finished = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let resolveResult!: (result: RecordingResult) => void;
  let rejectResult!: (error: Error) => void;
  const promise = new Promise<RecordingResult>((resolve, reject) => {
    resolveResult = resolve;
    rejectResult = reject;
  });
  void promise.catch(() => {});

  return {
    promise,
    isFinished: () => finished,
    finish: (result) => {
      if (!finished) {
        finished = true;
        resolveResult(result);
      }
    },
    fail: (error) => {
      if (!finished) {
        finished = true;
        rejectResult(error);
      }
    },
    clearTimer: () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    },
    setTimer: (nextTimer) => {
      timer = nextTimer;
    },
  };
}
