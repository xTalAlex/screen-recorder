import { isCaptureCancelled } from "@src/capture/screen";
import type { RecorderSettings } from "@src/settings";
import type { RecorderStartOptions } from "@src/session/types";
import {
  getSessionStatus,
  releaseCapture,
  setSessionStatus,
  type SessionState,
} from "@src/session/lifecycle/state";
import { startRecording } from "@src/session/lifecycle/begin/startRecording";

/** Captures the screen and starts the best available recorder. */
export async function beginSession(
  state: SessionState,
  settings: RecorderSettings,
  startOptions: RecorderStartOptions,
): Promise<boolean> {
  if (state.status === "disposed") {
    throw new Error("Recorder session has been disposed");
  }
  if (state.status !== "idle") {
    throw new Error("Recorder session is already active");
  }
  setSessionStatus(state, "beginning");
  let started = false;
  if (getSessionStatus(state) === "beginning") {
    try {
      started = await startRecording(state, settings, startOptions);
    } catch (error) {
      const cancelling = getSessionStatus(state) !== "beginning";
      releaseCapture(state);
      state.recording = null;
      if (!cancelling) setSessionStatus(state, "idle");
      if (!cancelling && !isCaptureCancelled(error)) {
        throw error;
      }
    }
  }
  return started;
}
