import type { StartDefaults } from "@src/controller/actions/startOptions";
import { createStartAction } from "@src/controller/actions/startRecording";
import { clearResult } from "@src/controller/preview";
import { type ControllerStore } from "@src/controller/state";
import { isControllerDisposed, transitionControllerStatus } from "@src/controller/status";
import type { RecorderControllerStartOptions } from "@src/controller/types";
import type { RecorderSession } from "@src/session/types";

/** Recording lifecycle actions exposed by the controller. */
export interface RecordingControls {
  start(options?: RecorderControllerStartOptions): Promise<boolean>;
  stop(): Promise<void>;
  pause(): void;
  resume(): void;
  togglePause(): void;
  discard(): void;
}

/** Creates start/stop/pause/discard actions for a controller. */
export function createRecordingControls(
  store: ControllerStore,
  session: RecorderSession,
  defaults: StartDefaults,
): RecordingControls {
  const { state } = store;
  const start = createStartAction(store, session, defaults);

  async function stop(): Promise<void> {
    if (
      !isControllerDisposed(state) &&
      (state.status === "requesting" ||
        state.status === "recording" ||
        state.status === "paused" ||
        state.status === "stopping")
    ) {
      await session.stop();
    }
  }

  function pause(): void {
    if (!isControllerDisposed(state) && state.status === "recording") {
      session.pause();
    }
  }

  function resume(): void {
    if (!isControllerDisposed(state) && state.status === "paused") {
      session.resume();
    }
  }

  function togglePause(): void {
    if (!isControllerDisposed(state)) {
      if (state.status === "recording") {
        pause();
      } else if (state.status === "paused") {
        resume();
      }
    }
  }

  function discard(): void {
    if (!isControllerDisposed(state) && (state.status === "stopped" || state.status === "error")) {
      clearResult(state);
      state.elapsedMs = 0;
      state.error = null;
      transitionControllerStatus(state, "idle");
      store.emit();
    }
  }

  return { start, stop, pause, resume, togglePause, discard };
}
