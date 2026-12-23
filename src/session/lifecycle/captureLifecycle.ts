import type { SessionRuntime } from "./runtime";

/** Applies the stored mute state to the captured microphone track. */
export function applyMicrophoneMute(runtime: SessionRuntime): void {
  const tracks = runtime.capture?.micStream?.getAudioTracks() ?? [];
  tracks.forEach((track) => {
    track.enabled = !runtime.microphoneMuted;
  });
}

/** Stops capture tracks and removes the screen-share listener. */
export function releaseCapture(runtime: SessionRuntime): void {
  if (runtime.capture !== null) {
    runtime.capture.videoTrack.removeEventListener("ended", runtime.onTrackEnded);
    runtime.capture.release();
    runtime.capture = null;
  }
}
