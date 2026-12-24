import { createSessionCallbacks } from "@src/controller/callbacks";
import { createRecordingControls } from "@src/controller/actions/recordingActions";
import { createSettingsControls } from "@src/controller/actions/settingsActions";
import { createControllerState, createControllerStore } from "@src/controller/state";
import { isControllerDisposed, transitionControllerStatus } from "@src/controller/status";
import type { RecorderController, RecorderControllerOptions } from "@src/controller/types";
import { createRecorderSession } from "@src/session/createRecorderSession";

/** Creates a framework-agnostic recorder controller with observable state. */
export function createRecorderController(
  options: RecorderControllerOptions = {},
): RecorderController {
  const { defaultMicrophoneLabelPrefix, listMicrophones, ...settings } = options;
  const store = createControllerStore(createControllerState());
  const session = createRecorderSession({
    ...settings,
    ...createSessionCallbacks(store),
  });
  const recording = createRecordingControls(store, session);
  const settingsControls = createSettingsControls(store, {
    defaultMicrophoneLabelPrefix,
    listMicrophones,
  });

  function dispose(): void {
    if (!isControllerDisposed(store.state)) {
      store.clearListeners();
      transitionControllerStatus(store.state, "disposed");
      session.dispose();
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
    loadMicrophones: () => settingsControls.loadMicrophones(),
    start: () => recording.start(),
    stop: () => recording.stop(),
    pause: () => recording.pause(),
    resume: () => recording.resume(),
    togglePause: () => recording.togglePause(),
    discard: () => recording.discard(),
    dispose,
  };
}
