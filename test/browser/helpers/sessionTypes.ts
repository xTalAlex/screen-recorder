export interface SessionRunOptions {
  settings?: Record<string, number>;
  start?: { microphone?: boolean; requireMicrophone?: boolean };
  fallback?: boolean;
  durationMs?: number;
  waitForAutoStop?: boolean;
  timeoutMs?: number;
  endScreenShareAfterMs?: number;
  pauseAfterMs?: number;
  pauseDurationMs?: number;
}

export interface SessionWarning {
  code: string;
  message: string;
  error: string;
}

/** Recorder session methods invoked by the in-browser harness. */
export interface BrowserSession {
  start(options?: Record<string, unknown>): Promise<boolean>;
  stop(): Promise<void>;
  pause(): void;
  resume(): void;
  dispose(): void;
  getStatus(): string;
}

export interface SessionError {
  code?: string;
  name?: string;
  message: string;
}

export interface SessionRunOutcome {
  started: boolean;
  warnings: SessionWarning[];
  error: SessionError | null;
  stopError: SessionError | null;
  micError: SessionError | null;
  result: {
    size: number;
    mimeType: string;
    durationMs: number;
    width: number | null;
    height: number | null;
  } | null;
  status: string;
}
