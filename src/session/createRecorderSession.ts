import { createRecordingClock } from "@src/clock";
import { resolveRecorderSettings } from "@src/settings";
import { createUnloadGuard } from "@src/session/unloadGuard";
import { beginSession } from "@src/session/lifecycle/begin/beginSession";
import { endSession } from "@src/session/lifecycle/end/endSession";
import { disposeSession } from "@src/session/lifecycle/controls/dispose";
import { setMicrophoneMuted } from "@src/session/lifecycle/controls/mute";
import { pauseSession, resumeSession } from "@src/session/lifecycle/controls/pause";
import type { SessionState } from "@src/session/lifecycle/state";
import type { RecorderSession, RecorderSessionOptions } from "@src/session/types";
import { createRepeatedCallback, invokeCallback } from "@src/support/callbacks";

/** Creates a recorder session that manages capture, encoding and lifecycle. */
export function createRecorderSession(options: RecorderSessionOptions): RecorderSession {
  const settings = resolveRecorderSettings(options);
  const state: SessionState = {
    capture: null,
    recording: null,
    endingPromise: null,
    startController: null,
    status: "idle",
    microphoneMuted: false,
    clock: createRecordingClock({
      maxDurationMs: settings.maxDurationMs,
      onTick: createRepeatedCallback(options.onElapsed),
      onMaxDuration: () => void endSession(state),
    }),
    unloadGuard: createUnloadGuard(),
    onTrackEnded: () => {},
    onStopped: (result) => invokeCallback(options.onStopped, result),
    onError: (error) => invokeCallback(options.onError, error),
    onStateChange: (status) => invokeCallback(options.onStateChange, status),
    onWarning: options.onWarning,
  };

  return {
    start: (startOptions = {}) => beginSession(state, settings, startOptions),
    stop: () => endSession(state),
    pause: () => pauseSession(state),
    resume: () => resumeSession(state),
    setMicrophoneMuted: (muted) => setMicrophoneMuted(state, muted),
    getStatus: () => state.status,
    dispose: () => disposeSession(state),
  };
}
