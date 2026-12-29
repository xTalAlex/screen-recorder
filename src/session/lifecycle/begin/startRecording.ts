import { captureScreen } from "@src/capture/screen";
import type { RecorderSettings } from "@src/settings";
import type { RecorderStartOptions } from "@src/session/types";
import type { SessionState } from "@src/session/lifecycle/state";
import { buildCaptureOptions } from "@src/session/lifecycle/begin/captureOptions";
import { runStartAttempt } from "@src/session/lifecycle/begin/runStartAttempt";
import { isCurrentStartAttempt } from "@src/session/lifecycle/begin/startAttempt";

/** Captures the screen and starts a recorder if the attempt is still current. */
export async function startRecording(
  state: SessionState,
  settings: RecorderSettings,
  startOptions: RecorderStartOptions,
  controller: AbortController,
): Promise<boolean> {
  const capture = await captureScreen(buildCaptureOptions(settings, startOptions, state.onWarning));
  let started = false;
  if (isCurrentStartAttempt(state, controller) && state.status === "beginning") {
    started = await runStartAttempt(state, capture, controller, settings, startOptions);
  } else {
    capture.release();
  }
  return started;
}
