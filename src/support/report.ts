/** Optional consumer hook that receives recoverable recorder warnings. */
export type WarningHandler = (message: string, error?: unknown) => void;

/** Consumer hooks that replace the default console diagnostics. */
export interface DiagnosticHandlers {
  error?: (message: string, error: unknown) => void;
  warning?: (message: string, error?: unknown) => void;
}

let diagnostics: DiagnosticHandlers | null = null;

/** Replaces diagnostics; omitted handlers disable them and the returned function restores previous behavior. */
export function configureDiagnostics(handlers: DiagnosticHandlers = {}): () => void {
  const previous = diagnostics;
  const installed = { ...handlers };
  diagnostics = installed;
  return () => {
    if (diagnostics === installed) diagnostics = previous;
  };
}

/** Restores the default console diagnostics after configuration or disabling. */
export function resetDiagnostics(): void {
  diagnostics = null;
}

/** Calls an installed diagnostic hook or the protected console fallback. */
function dispatchDiagnostic(
  key: keyof DiagnosticHandlers,
  message: string,
  error: unknown,
  fallback: () => void,
): void {
  if (diagnostics === null) {
    try {
      fallback();
    } catch {
      // Console implementations can be replaced or throw in constrained runtimes.
    }
  } else {
    const handler = diagnostics[key];
    if (handler) {
      try {
        const result = handler(message, error) as unknown;
        if (result !== undefined) void Promise.resolve(result).catch(() => {});
      } catch {
        // Diagnostics must never interrupt recorder lifecycle.
      }
    }
  }
}

/** Reports a non-fatal recorder problem through diagnostics or console.error. */
export function reportError(message: string, error: unknown): void {
  dispatchDiagnostic("error", message, error, () => console.error(message, error));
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
    dispatchDiagnostic("warning", message, error, () => {
      if (error === undefined) console.warn(message);
      else console.warn(message, error);
    });
  }
}
