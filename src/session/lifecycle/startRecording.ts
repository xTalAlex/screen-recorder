import { captureScreen, isCaptureCancelled } from "../../capture";
import { startRecorder } from "../../recording";
import type { RecorderSettings } from "../../settings";
import type { RecorderStartOptions } from "../types";
import { applyMicrophoneMute, releaseCapture } from "./captureLifecycle";
import type { SessionRuntime } from "./runtime";
import { abortSession, stopSession } from "./stopRecording";

/** Captures the screen and starts the best available recorder. */
export async function startRecording(
  runtime: SessionRuntime,
  settings: RecorderSettings,
  startOptions: RecorderStartOptions,
): Promise<boolean> {
  try {
    const capture = await captureScreen({
      microphoneDeviceId: startOptions.microphoneDeviceId,
      frameRateFps: settings.frameRateFps,
    });
    runtime.capture = capture;
    runtime.microphoneMuted = startOptions.microphoneMuted ?? false;
    applyMicrophoneMute(runtime);
    runtime.onTrackEnded = () => void stopSession(runtime);
    capture.videoTrack.addEventListener("ended", runtime.onTrackEnded);
    runtime.recording = await startRecorder(capture, {
      settings,
      onError: (error) => void abortSession(runtime, error),
      onSizeLimit: () => void stopSession(runtime),
    });
    runtime.stopping = false;
    runtime.paused = false;
    runtime.clock.start();
    runtime.unloadGuard.activate();
    return true;
  } catch (error) {
    releaseCapture(runtime);
    runtime.recording = null;
    if (isCaptureCancelled(error)) return false;
    throw error;
  }
}
