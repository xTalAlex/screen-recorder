import type { ScreenCapture } from "@src/capture/screen";
import type { RecordingClock } from "@src/clock";
import type { RecorderError } from "@src/errors";
import type { ActiveRecording, RecordingResult } from "@src/recording";
import type { SessionStatus } from "@src/session/status";
import type { UnloadGuard } from "@src/session/unloadGuard";
import type { WarningHandler } from "@src/support/report";

/** Mutable state shared by the session lifecycle actions. */
export interface SessionState {
  capture: ScreenCapture | null;
  recording: ActiveRecording | null;
  endingPromise: Promise<void> | null;
  startController: AbortController | null;
  status: SessionStatus;
  microphoneMuted: boolean;
  clock: RecordingClock;
  unloadGuard: UnloadGuard;
  onTrackEnded: () => void;
  onStopped(result: RecordingResult): void;
  onError(error: RecorderError): void;
  onStateChange(status: SessionStatus): void;
  onWarning?: WarningHandler;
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
    state.onTrackEnded = () => {};
  }
}
