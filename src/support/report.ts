/** Optional consumer hook that receives recoverable recorder warnings. */
export type WarningHandler = (message: string, error?: unknown) => void;

/** Reports a non-fatal recorder problem to the console. */
export function reportError(message: string, error: unknown): void {
  console.error(message, error);
}

/** Reports a recoverable recorder warning through a handler or the console. */
export function reportWarning(message: string, error: unknown, handler?: WarningHandler): void {
  if (handler) {
    try {
      handler(message, error);
    } catch (callbackError) {
      console.error("Recorder warning callback failed", callbackError);
    }
  } else {
    console.warn(message, error);
  }
}
