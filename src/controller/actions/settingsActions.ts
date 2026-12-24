import { listMicrophones as defaultListMicrophones } from "@src/capture/microphones/listMicrophones";
import { invokeCallback } from "@src/controller/callbacks/notify";
import type { ControllerStore } from "@src/controller/state";
import { isControllerDisposed } from "@src/controller/status";
import type { RecorderControllerOptions } from "@src/controller/types";
import { toRecorderError, type RecorderError } from "@src/errors";
import type { RecorderSession } from "@src/session/types";
import { isRecordingSupported } from "@src/support/capabilities";

/** Capability and microphone actions exposed by the controller. */
export interface SettingsControls {
  checkBrowserSupport(): boolean | null;
  loadMicrophones(): Promise<void>;
  setSelectedMicrophoneId(deviceId: string): void;
  setMicrophoneMuted(muted: boolean): void;
}

/** Creates support and microphone actions for a controller. */
export function createSettingsControls(
  store: ControllerStore,
  session: RecorderSession,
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
          failure = toRecorderError(error, options.classifyError);
          state.microphonesError = failure;
        }
      } finally {
        if (!isControllerDisposed(state) && currentRequest === requestId) {
          state.microphonesLoading = false;
          store.emit();
        }
      }
      if (failure !== null) {
        invokeCallback(() => options.onError?.(failure));
        throw failure;
      }
    }
  }

  function setSelectedMicrophoneId(deviceId: string): void {
    if (!isControllerDisposed(state) && state.selectedMicrophoneId !== deviceId) {
      state.selectedMicrophoneId = deviceId;
      store.emit();
    }
  }

  function setMicrophoneMuted(muted: boolean): void {
    if (!isControllerDisposed(state) && state.microphoneMuted !== muted) {
      state.microphoneMuted = muted;
      session.setMicrophoneMuted(muted);
      store.emit();
    }
  }

  return { checkBrowserSupport, loadMicrophones, setSelectedMicrophoneId, setMicrophoneMuted };
}
