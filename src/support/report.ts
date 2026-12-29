import { dispatchErrorDiagnostic, dispatchWarningDiagnostic } from "@src/support/diagnostics";
import type { RecorderWarning, RecorderWarningCode, WarningHandler } from "@src/support/types";

/** Creates a structured warning, omitting an absent cause. */
function createWarning(
  code: RecorderWarningCode,
  message: string,
  cause: unknown,
): RecorderWarning {
  return cause === undefined ? { code, message } : { code, message, cause };
}

/** Reports a non-fatal recorder problem through diagnostics or console.error. */
export function reportError(message: string, error: unknown): void {
  dispatchErrorDiagnostic(message, error);
}

/** Invokes a consumer warning handler and reports its failures as diagnostic errors. */
function invokeWarningHandler(warning: RecorderWarning, handler: WarningHandler): void {
  try {
    const result = handler(warning) as unknown;
    if (result !== undefined) {
      void Promise.resolve(result).catch((callbackError) => {
        reportError("Recorder warning callback failed", callbackError);
      });
    }
  } catch (callbackError) {
    reportError("Recorder warning callback failed", callbackError);
  }
}

/** Reports a recoverable recorder warning through a handler, diagnostics or console.warn. */
export function reportWarning(
  code: RecorderWarningCode,
  message: string,
  cause: unknown,
  handler?: WarningHandler,
): void {
  const warning = createWarning(code, message, cause);
  if (handler) {
    invokeWarningHandler(warning, handler);
  } else {
    dispatchWarningDiagnostic(warning);
  }
}
