/** Optional consumer hook that receives recoverable recorder warnings. */
export type WarningHandler = (message: string, error?: unknown) => void;

/** Consumer hooks that replace the default console diagnostics. */
export interface DiagnosticHandlers {
  error?: (message: string, error: unknown) => void;
  warning?: (message: string, error?: unknown) => void;
}

let diagnostics: DiagnosticHandlers = {};

/** Configures or disables internal diagnostic fallbacks without affecting recording. */
export function configureDiagnostics(handlers: DiagnosticHandlers = {}): void {
  diagnostics = { ...handlers };
}

/** Calls a diagnostic hook or console fallback without letting it throw or reject. */
function dispatchDiagnostic(
  handler: ((message: string, error: unknown) => void) | undefined,
  message: string,
  error: unknown,
  fallback: () => void,
): void {
  if (handler) {
    try {
      const result = handler(message, error) as unknown;
      if (result !== undefined) void Promise.resolve(result).catch(() => {});
    } catch {
      // Diagnostics must never interrupt recorder lifecycle.
    }
  } else {
    try {
      fallback();
    } catch {
      // Console implementations can be replaced or throw in constrained runtimes.
    }
  }
}

/** Reports a non-fatal recorder problem through configured diagnostics or console.error. */
export function reportError(message: string, error: unknown): void {
  dispatchDiagnostic(diagnostics.error, message, error, () => console.error(message, error));
}

/** Reports a recoverable recorder warning through a handler, diagnostics or console.warn. */
export function reportWarning(message: string, error: unknown, handler?: WarningHandler): void {
  if (handler) {
    try {
      const result = handler(message, error) as unknown;
      if (result !== undefined) {
        void Promise.resolve(result).catch((callbackError) => {
          reportError("Recorder warning callback failed", callbackError);
        });
      }
    } catch (callbackError) {
      reportError("Recorder warning callback failed", callbackError);
    }
  } else {
    dispatchDiagnostic(diagnostics.warning, message, error, () => {
      if (error === undefined) console.warn(message);
      else console.warn(message, error);
    });
  }
}
