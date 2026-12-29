export interface SessionRunOptions {
  settings?: Record<string, number>;
  start?: { microphone?: boolean; requireMicrophone?: boolean };
  fallback?: boolean;
  durationMs?: number;
  waitForAutoStop?: boolean;
  timeoutMs?: number;
}

export interface SessionWarning {
  message: string;
  error: string;
}

export interface SessionError {
  code?: string;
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
