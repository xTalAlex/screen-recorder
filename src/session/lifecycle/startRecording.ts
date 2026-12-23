import { type CaptureOptions, captureScreen, isCaptureCancelled } from "../../capture";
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
  if (runtime.status === "disposed") {
    throw new Error("Recorder session has been disposed");
  }
  if (runtime.status !== "idle") {
    throw new Error("Recorder session is already active");
  }
  runtime.status = "starting";
  let started = false;

  try {
    const captureOptions: CaptureOptions = {
      microphoneDeviceId: startOptions.microphoneDeviceId,
      frameRateFps: settings.frameRateFps,
    };
    if (startOptions.requireMicrophone !== undefined) {
      captureOptions.requireMicrophone = startOptions.requireMicrophone;
    }
    if (startOptions.onMicrophoneError !== undefined) {
      captureOptions.onMicrophoneError = startOptions.onMicrophoneError;
    }
    const capture = await captureScreen(captureOptions);
    runtime.capture = capture;

    if (runtime.status === "starting") {
      runtime.microphoneMuted = startOptions.microphoneMuted ?? false;
      applyMicrophoneMute(runtime);
      runtime.onTrackEnded = () => void stopSession(runtime);
      capture.videoTrack.addEventListener("ended", runtime.onTrackEnded);

      const recording = await startRecorder(capture, {
        settings,
        onError: (error) => void abortSession(runtime, error),
        onSizeLimit: () => void stopSession(runtime),
      });

      if (runtime.status === "starting") {
        runtime.recording = recording;
        runtime.status = "recording";
        runtime.clock.start();
        runtime.unloadGuard.activate();
        started = true;
      } else {
        await recording.cancel().catch(() => {});
        releaseCapture(runtime);
      }
    } else {
      releaseCapture(runtime);
    }
  } catch (error) {
    const cancelling = runtime.status !== "starting";
    releaseCapture(runtime);
    runtime.recording = null;
    if (!cancelling) runtime.status = "idle";
    if (!cancelling && !isCaptureCancelled(error)) {
      throw error;
    }
  }
  return started;
}
