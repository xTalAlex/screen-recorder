import { captureScreen } from "../../../capture/screen";
import { startRecorder } from "../../../recording";
import type { RecorderSettings } from "../../../settings";
import type { RecorderStartOptions } from "../../types";
import { endSession } from "../end/endSession";
import { failSession } from "../end/failSession";
import {
  applyMicrophoneMute,
  releaseCapture,
  type SessionState,
} from "../state";
import { buildCaptureOptions } from "./captureOptions";

/** Captures the screen and starts a recorder if the session is still beginning. */
export async function startRecording(
  state: SessionState,
  settings: RecorderSettings,
  startOptions: RecorderStartOptions,
): Promise<boolean> {
  const capture = await captureScreen(buildCaptureOptions(settings, startOptions));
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
    });
    if (state.status === "beginning") {
      state.recording = recording;
      state.status = "recording";
      state.clock.start();
      state.unloadGuard.activate();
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
