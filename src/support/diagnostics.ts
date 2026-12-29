import type { DiagnosticHandlers, RecorderWarning } from "@src/support/types";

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

/** Invokes a diagnostic handler while containing sync throws and async rejections. */
function invokeDiagnostic(call: () => unknown): void {
  try {
    const result = call();
    if (result !== undefined) void Promise.resolve(result).catch(() => {});
  } catch {
    // Diagnostics must never interrupt recorder lifecycle.
  }
}

/** Runs an installed handler when configured, otherwise the protected console fallback. */
function dispatchDiagnostic(fallback: () => void, handler: (() => unknown) | undefined): void {
  if (diagnostics === null) {
    try {
      fallback();
    } catch {
      // Console implementations can be replaced or throw in constrained runtimes.
    }
  } else if (handler) {
    invokeDiagnostic(handler);
  }
}

/** Routes an error report through diagnostics or console.error. */
export function dispatchErrorDiagnostic(message: string, error: unknown): void {
  const handler = diagnostics?.error;
  dispatchDiagnostic(
    () => console.error(message, error),
    handler ? () => handler(message, error) : undefined,
  );
}

/** Routes a structured warning through diagnostics or console.warn. */
export function dispatchWarningDiagnostic(warning: RecorderWarning): void {
  const handler = diagnostics?.warning;
  dispatchDiagnostic(
    () => {
      if (warning.cause === undefined) console.warn(warning.message);
      else console.warn(warning.message, warning.cause);
    },
    handler ? () => handler(warning) : undefined,
  );
}
