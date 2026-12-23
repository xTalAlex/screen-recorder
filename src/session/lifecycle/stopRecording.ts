import type { ActiveRecording } from "../../recording";
import { releaseCapture } from "./captureLifecycle";
import type { SessionRuntime } from "./runtime";

/** Guards against concurrent stops and detaches the active recording. */
function takeRecording(runtime: SessionRuntime): ActiveRecording | null {
  let recording: ActiveRecording | null = null;
  if (runtime.status === "recording" || runtime.status === "paused") {
    runtime.status = "stopping";
    runtime.clock.stop();
    runtime.unloadGuard.deactivate();
    recording = runtime.recording;
    runtime.recording = null;
  }
  return recording;
}

function finishStop(runtime: SessionRuntime): void {
  if (runtime.status === "stopping") runtime.status = "idle";
}

/** Stops the active recording, releasing capture and reporting the result. */
export async function stopSession(runtime: SessionRuntime): Promise<void> {
  if (runtime.status === "starting") {
    runtime.status = "idle";
  } else {
    const recording = takeRecording(runtime);
    if (recording !== null) {
      try {
        const result = await recording.stop();
        releaseCapture(runtime);
        if (runtime.status !== "disposed") runtime.onStopped(result);
      } catch (error) {
        console.error("Recording stop failed", error);
        releaseCapture(runtime);
        if (runtime.status !== "disposed") runtime.onError(error);
      } finally {
        finishStop(runtime);
      }
    }
  }
}

/** Cancels a failed recording and reports the error to the session callbacks. */
export async function abortSession(
  runtime: SessionRuntime,
  error: unknown,
): Promise<void> {
  if (runtime.status === "starting") {
    runtime.status = "idle";
    runtime.onError(error);
  } else {
    const recording = takeRecording(runtime);
    if (recording !== null) {
      try {
        await recording.cancel().catch(() => {});
        releaseCapture(runtime);
        if (runtime.status !== "disposed") runtime.onError(error);
      } finally {
        finishStop(runtime);
      }
    }
  }
}
