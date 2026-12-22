import { applyMicrophoneMute, releaseCapture } from "./captureLifecycle";
import type { SessionRuntime } from "./runtime";

/** Pauses an active recording and its elapsed clock. */
export function pauseSession(runtime: SessionRuntime): void {
  if (runtime.stopping || runtime.recording === null || runtime.paused) return;
  runtime.paused = true;
  runtime.clock.pause();
  runtime.recording.pause();
}

/** Resumes a paused recording and its elapsed clock. */
export function resumeSession(runtime: SessionRuntime): void {
  if (runtime.stopping || runtime.recording === null || !runtime.paused) return;
  runtime.paused = false;
  runtime.clock.resume();
  runtime.recording.resume();
}

/** Updates the stored mute flag and applies it to the microphone tracks. */
export function setMicrophoneMuted(
  runtime: SessionRuntime,
  muted: boolean,
): void {
  runtime.microphoneMuted = muted;
  applyMicrophoneMute(runtime);
}

/** Stops timers and cancels any active recording without reporting a result. */
export function disposeSession(runtime: SessionRuntime): void {
  runtime.clock.stop();
  runtime.unloadGuard.deactivate();
  void runtime.recording?.cancel().catch(() => {});
  runtime.recording = null;
  releaseCapture(runtime);
}
