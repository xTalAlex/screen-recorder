import type { ControllerStore } from "@src/controller/state";
import { isControllerDisposed } from "@src/controller/status";
import { isRecordingSupported } from "@src/support/capabilities";

/** Capability actions exposed by the controller. */
export interface SettingsControls {
  checkBrowserSupport(): boolean | null;
}

/** Creates support actions for a controller. */
export function createSettingsControls(store: ControllerStore): SettingsControls {
  const { state } = store;

  function checkBrowserSupport(): boolean | null {
    if (!isControllerDisposed(state)) {
      const supported = isRecordingSupported();
      if (supported !== state.recordingSupported) {
        state.recordingSupported = supported;
        store.emit();
      }
    }
    return state.recordingSupported;
  }

  return { checkBrowserSupport };
}
