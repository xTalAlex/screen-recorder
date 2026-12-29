import { createSessionCallbacks } from "@src/controller/callbacks";
import { createRecordingControls } from "@src/controller/actions/recordingActions";
import { createSettingsControls } from "@src/controller/actions/settingsActions";
import { revokePreview } from "@src/controller/preview";
import { createControllerState, createControllerStore } from "@src/controller/state";
import { isControllerDisposed, transitionControllerStatus } from "@src/controller/status";
import type { RecorderController, RecorderControllerOptions } from "@src/controller/types";
import { createRecorderSession } from "@src/session/createRecorderSession";

/** Creates a framework-agnostic recorder controller with observable state. */
export function createRecorderController(
  options: RecorderControllerOptions = {},
): RecorderController {
  const {
    defaultMicrophoneLabelPrefix: _labelPrefix,
    preview,
    listMicrophones: _listMicrophones,
    selectedMicrophoneId,
    microphoneMuted,
    microphone,
    systemAudio,
    requireMicrophone,
    onMicrophoneError,
    onStopped,
    onError,
    classifyError,
    onWarning,
    ...settings
  } = options;
  const store = createControllerStore(
    createControllerState({ selectedMicrophoneId, microphoneMuted }),
  );
  const session = createRecorderSession({
    ...settings,
    onWarning,
    ...createSessionCallbacks(store, {
      preview: preview ?? false,
      classifyError,
      onStopped,
      onError,
    }),
  });
  const defaults = {
    microphone,
    systemAudio,
    requireMicrophone,
    onMicrophoneError,
    classifyError,
    onError,
  };
  const recording = createRecordingControls(store, session, defaults);
  const settingsControls = createSettingsControls(store, session, options);

  function dispose(): void {
    if (!isControllerDisposed(store.state)) {
      store.clearListeners();
      transitionControllerStatus(store.state, "disposed");
      session.dispose();
      revokePreview(store.state);
      store.state.elapsedMs = 0;
      store.state.microphonesLoading = false;
      store.state.microphonesError = null;
      store.state.result = null;
      store.state.error = null;
      store.emit();
    }
  }

  return {
    getSnapshot: () => store.getSnapshot(),
    subscribe: (listener) => store.subscribe(listener),
    checkBrowserSupport: () => settingsControls.checkBrowserSupport(),
    loadMicrophones: (loadOptions) => settingsControls.loadMicrophones(loadOptions),
    setSelectedMicrophoneId: (deviceId) => settingsControls.setSelectedMicrophoneId(deviceId),
    setMicrophoneMuted: (muted) => settingsControls.setMicrophoneMuted(muted),
    start: (startOptions) => recording.start(startOptions),
    stop: () => recording.stop(),
    pause: () => recording.pause(),
    resume: () => recording.resume(),
    togglePause: () => recording.togglePause(),
    discard: () => recording.discard(),
    dispose,
  };
}
