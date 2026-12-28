import { captureScreen } from "@src/capture/screen";
import { startRecorder } from "@src/recording";
import type { RecorderSettings } from "@src/settings";
import type { RecorderStartOptions } from "@src/session/types";
import { endSession } from "@src/session/lifecycle/end/endSession";
import { failSession } from "@src/session/lifecycle/end/failSession";
import { getSessionStatus, transitionSessionStatus } from "@src/session/status";
import {
  applyMicrophoneMute,
  releaseCapture,
  type SessionState,
} from "@src/session/lifecycle/state";
import { buildCaptureOptions } from "@src/session/lifecycle/begin/captureOptions";

/** Captures the screen and starts a recorder if the session is still beginning. */
export async function startRecording(
  state: SessionState,
  settings: RecorderSettings,
  startOptions: RecorderStartOptions,
): Promise<boolean> {
  const capture = await captureScreen(buildCaptureOptions(settings, startOptions, state.onWarning));
  state.capture = capture;
  let started = false;
  if (state.status === "beginning") {
    state.microphoneMuted = startOptions.microphoneMuted ?? false;
    applyMicrophoneMute(state);
    state.onTrackEnded = () => void endSession(state);
    capture.videoTrack.addEventListener("ended", state.onTrackEnded);
    const recording = await startRecorder(capture, {
      settings,
      onError: (error) => void failSession(state, error),
      onSizeLimit: () => void endSession(state),
      onWarning: state.onWarning,
    });
    if (getSessionStatus(state) === "beginning") {
      state.recording = recording;
      state.clock.start();
      state.unloadGuard.activate();
      transitionSessionStatus(state, "recording");
      started = true;
    } else {
      await recording.cancel().catch(() => {});
      releaseCapture(state);
    }
  } else {
    releaseCapture(state);
  }
  return started;
}
