import type { ScreenCapture } from "@src/capture/screen";
import type { RecordingClock } from "@src/clock";
import type { RecorderError } from "@src/errors";
import type { ActiveRecording, RecordingResult } from "@src/recording";
import type { SessionStatus } from "@src/session/types";
import type { UnloadGuard } from "@src/session/unloadGuard";

/** Mutable state shared by the session lifecycle actions. */
export interface SessionState {
  capture: ScreenCapture | null;
  recording: ActiveRecording | null;
  status: SessionStatus;
  microphoneMuted: boolean;
  clock: RecordingClock;
  unloadGuard: UnloadGuard;
  onTrackEnded: () => void;
  onStopped(result: RecordingResult): void;
  onError(error: RecorderError): void;
  onStateChange(status: SessionStatus): void;
}

/** Reads the current lifecycle status without TypeScript control-flow narrowing. */
export function getSessionStatus(state: SessionState): SessionStatus {
  return state.status;
}

/** Updates the lifecycle status and notifies listeners when it changes. */
export function setSessionStatus(state: SessionState, status: SessionStatus): void {
  if (state.status !== status) {
    state.status = status;
    state.onStateChange(status);
  }
}

/** Applies the stored mute state to the captured microphone track. */
export function applyMicrophoneMute(state: SessionState): void {
  const tracks = state.capture?.micStream?.getAudioTracks() ?? [];
  tracks.forEach((track) => {
    track.enabled = !state.microphoneMuted;
  });
}

/** Stops capture tracks and removes the screen-share listener. */
export function releaseCapture(state: SessionState): void {
  if (state.capture !== null) {
    state.capture.videoTrack.removeEventListener("ended", state.onTrackEnded);
    state.capture.release();
    state.capture = null;
  }
}
