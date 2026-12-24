import { listMicrophones as defaultListMicrophones } from "@src/capture/microphones/listMicrophones";
import type { ControllerStore } from "@src/controller/state";
import { isControllerDisposed } from "@src/controller/status";
import type { RecorderControllerOptions } from "@src/controller/types";
import { toRecorderError, type RecorderError } from "@src/errors";
import { isRecordingSupported } from "@src/support/capabilities";

/** Capability and microphone actions exposed by the controller. */
export interface SettingsControls {
  checkBrowserSupport(): boolean | null;
  loadMicrophones(): Promise<void>;
}

/** Creates support and microphone actions for a controller. */
export function createSettingsControls(
  store: ControllerStore,
  options: RecorderControllerOptions,
): SettingsControls {
  const { state } = store;
  const list = options.listMicrophones ?? defaultListMicrophones;
  let requestId = 0;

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

  async function loadMicrophones(): Promise<void> {
    if (!isControllerDisposed(state)) {
      requestId += 1;
      const currentRequest = requestId;
      state.microphonesLoading = true;
      state.microphonesError = null;
      store.emit();
      let failure: RecorderError | null = null;
      try {
        const microphones = await list({
          defaultLabelPrefix: options.defaultMicrophoneLabelPrefix,
        });
        if (!isControllerDisposed(state) && currentRequest === requestId) {
          state.microphones = microphones;
        }
      } catch (error) {
        if (!isControllerDisposed(state) && currentRequest === requestId) {
          failure = toRecorderError(error);
          state.microphonesError = failure;
        }
      } finally {
        if (!isControllerDisposed(state) && currentRequest === requestId) {
          state.microphonesLoading = false;
          store.emit();
        }
      }
      if (failure !== null) {
        throw failure;
      }
    }
  }

  return { checkBrowserSupport, loadMicrophones };
}
