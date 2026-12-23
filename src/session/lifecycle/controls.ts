import { applyMicrophoneMute, releaseCapture } from "./captureLifecycle";
import type { SessionRuntime } from "./runtime";

/** Pauses an active recording and its elapsed clock. */
export function pauseSession(runtime: SessionRuntime): void {
  if (runtime.status === "recording" && runtime.recording !== null) {
    runtime.status = "paused";
    runtime.clock.pause();
    runtime.recording.pause();
  }
}

/** Resumes a paused recording and its elapsed clock. */
export function resumeSession(runtime: SessionRuntime): void {
  if (runtime.status === "paused" && runtime.recording !== null) {
    runtime.status = "recording";
    runtime.clock.resume();
    runtime.recording.resume();
  }
}

/** Updates the stored mute flag and applies it to the microphone tracks. */
export function setMicrophoneMuted(
  runtime: SessionRuntime,
  muted: boolean,
): void {
  if (runtime.status !== "disposed") {
    runtime.microphoneMuted = muted;
    applyMicrophoneMute(runtime);
  }
}

/** Permanently disposes the session, cancelling recording and capture. */
export function disposeSession(runtime: SessionRuntime): void {
  if (runtime.status !== "disposed") {
    runtime.status = "disposed";
    runtime.clock.stop();
    runtime.unloadGuard.deactivate();
    void runtime.recording?.cancel().catch(() => {});
    runtime.recording = null;
    releaseCapture(runtime);
  }
}
