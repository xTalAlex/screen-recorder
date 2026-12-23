import { createRecordingClock } from "../clock";
import { resolveRecorderSettings } from "../settings";
import { createUnloadGuard } from "./unloadGuard";
import { beginSession } from "./lifecycle/begin/beginSession";
import { endSession } from "./lifecycle/end/endSession";
import { disposeSession } from "./lifecycle/controls/dispose";
import { setMicrophoneMuted } from "./lifecycle/controls/mute";
import { pauseSession, resumeSession } from "./lifecycle/controls/pause";
import type { SessionState } from "./lifecycle/state";
import type { RecorderSession, RecorderSessionOptions } from "./types";

/** Creates a recorder session that manages capture, encoding and lifecycle. */
export function createRecorderSession(
  options: RecorderSessionOptions,
): RecorderSession {
  const settings = resolveRecorderSettings(options);
  const state: SessionState = {
    capture: null,
    recording: null,
    status: "idle",
    microphoneMuted: false,
    clock: createRecordingClock({
      maxDurationMs: settings.maxDurationMs,
      onTick: (ms) => options.onElapsed(ms),
      onMaxDuration: () => void endSession(state),
    }),
    unloadGuard: createUnloadGuard(),
    onTrackEnded: () => {},
    onStopped: (result) => options.onStopped(result),
    onError: (error) => options.onError(error),
  };

  return {
    start: (startOptions = {}) => beginSession(state, settings, startOptions),
    stop: () => endSession(state),
    pause: () => pauseSession(state),
    resume: () => resumeSession(state),
    setMicrophoneMuted: (muted) => setMicrophoneMuted(state, muted),
    dispose: () => disposeSession(state),
  };
}
