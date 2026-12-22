import { createRecordingClock } from "../clock";
import { resolveRecorderSettings } from "../settings";
import {
  disposeSession,
  pauseSession,
  resumeSession,
  setMicrophoneMuted,
} from "./controls";
import type { SessionRuntime } from "./runtime";
import { startRecording } from "./startRecording";
import { stopSession } from "./stopRecording";
import type { RecorderSession, RecorderSessionOptions } from "./types";
import { createUnloadGuard } from "./unloadGuard";

/** Creates a recorder session that manages capture, encoding and lifecycle. */
export function createRecorderSession(
  options: RecorderSessionOptions,
): RecorderSession {
  const settings = resolveRecorderSettings(options);
  const runtime: SessionRuntime = {
    capture: null,
    recording: null,
    stopping: false,
    paused: false,
    microphoneMuted: false,
    clock: createRecordingClock({
      maxDurationMs: settings.maxDurationMs,
      onTick: (ms) => options.onElapsed(ms),
      onMaxDuration: () => void stopSession(runtime),
    }),
    unloadGuard: createUnloadGuard(),
    onTrackEnded: () => {},
    onStopped: (result) => options.onStopped(result),
    onError: (error) => options.onError(error),
  };

  return {
    start: (startOptions = {}) =>
      startRecording(runtime, settings, startOptions),
    stop: () => stopSession(runtime),
    pause: () => pauseSession(runtime),
    resume: () => resumeSession(runtime),
    setMicrophoneMuted: (muted) => setMicrophoneMuted(runtime, muted),
    dispose: () => disposeSession(runtime),
  };
}
