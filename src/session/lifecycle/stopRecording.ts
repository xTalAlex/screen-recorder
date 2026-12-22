import type { ActiveRecording } from "../../recording";
import { releaseCapture } from "./captureLifecycle";
import type { SessionRuntime } from "./runtime";

/** Guards against concurrent stops and detaches the active recording. */
function takeRecording(runtime: SessionRuntime): ActiveRecording | null {
  if (runtime.stopping || runtime.recording === null) return null;
  runtime.stopping = true;
  runtime.clock.stop();
  runtime.unloadGuard.deactivate();
  const recording = runtime.recording;
  runtime.recording = null;
  return recording;
}

/** Stops the active recording, releasing capture and reporting the result. */
export async function stopSession(runtime: SessionRuntime): Promise<void> {
  const recording = takeRecording(runtime);
  if (recording === null) return;
  try {
    const result = await recording.stop();
    releaseCapture(runtime);
    runtime.onStopped(result);
  } catch (error) {
    console.error("Recording stop failed", error);
    releaseCapture(runtime);
    runtime.onError(error);
  } finally {
    runtime.stopping = false;
  }
}

/** Cancels a failed recording and reports the error to the session callbacks. */
export async function abortSession(
  runtime: SessionRuntime,
  error: unknown,
): Promise<void> {
  const recording = takeRecording(runtime);
  if (recording === null) return;
  try {
    await recording.cancel().catch(() => {});
    releaseCapture(runtime);
    runtime.onError(error);
  } finally {
    runtime.stopping = false;
  }
}
