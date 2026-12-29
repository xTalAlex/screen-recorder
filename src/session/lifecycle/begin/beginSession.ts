import { isCaptureCancelled, toRecorderError } from "@src/errors";
import type { RecorderSettings } from "@src/settings";
import type { RecorderStartOptions } from "@src/session/types";
import { getSessionStatus, transitionSessionStatus } from "@src/session/status";
import type { SessionState } from "@src/session/lifecycle/state";
import { buildCaptureOptions } from "@src/session/lifecycle/begin/captureOptions";
import { assertCaptureOptions } from "@src/capture/screen/validateCaptureOptions";
import type { CaptureOptions } from "@src/capture/screen";
import { startRecording } from "@src/session/lifecycle/begin/startRecording";
import {
  beginStartAttempt,
  invalidateStartAttempt,
  isCurrentStartAttempt,
} from "@src/session/lifecycle/begin/startAttempt";

/** Captures the screen and starts the best available recorder. */
export async function beginSession(
  state: SessionState,
  settings: RecorderSettings,
  startOptions: RecorderStartOptions,
): Promise<boolean> {
  if (state.status === "disposed") {
    throw toRecorderError(new Error("Recorder session has been disposed"));
  }
  if (state.status !== "idle") {
    throw toRecorderError(new Error("Recorder session is already active"));
  }
  assertCaptureOptions(startOptions as CaptureOptions);
  const captureOptions = buildCaptureOptions(settings, startOptions, state.onWarning);
  assertCaptureOptions(captureOptions);
  const controller = beginStartAttempt(state);
  transitionSessionStatus(state, "beginning");
  let started = false;
  if (getSessionStatus(state) === "beginning") {
    try {
      started = await startRecording(state, captureOptions, settings, startOptions, controller);
    } catch (error) {
      const active = isCurrentStartAttempt(state, controller);
      if (active && getSessionStatus(state) === "beginning") {
        state.recording = null;
        invalidateStartAttempt(state);
        transitionSessionStatus(state, "idle");
        if (!isCaptureCancelled(error)) throw toRecorderError(error);
      }
    }
  }
  return started;
}
