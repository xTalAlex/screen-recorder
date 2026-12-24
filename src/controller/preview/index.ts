import type { ControllerState } from "@src/controller/state";
import type { RecordingResult } from "@src/recording/types";

/** Revokes and clears the current preview URL. */
export function revokePreview(state: ControllerState): void {
  if (state.previewUrl !== null) {
    URL.revokeObjectURL(state.previewUrl);
    state.previewUrl = null;
  }
}

/** Clears the finished recording result and its preview URL. */
export function clearResult(state: ControllerState): void {
  revokePreview(state);
  state.result = null;
}

/** Stores a finished recording and optionally creates its preview URL. */
export function setResult(state: ControllerState, result: RecordingResult, preview: boolean): void {
  clearResult(state);
  state.result = result;
  if (preview) {
    state.previewUrl = URL.createObjectURL(result.blob);
  }
}
