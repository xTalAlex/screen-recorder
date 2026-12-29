/** Checks whether a media track has not ended. */
export function isLiveTrack(track: MediaStreamTrack): boolean {
  return track.readyState !== "ended";
}

/** Stops ended tracks and returns a stream containing only live tracks. */
export function normalizeMediaStream(stream: MediaStream): {
  stream: MediaStream;
  removed: number;
} {
  const tracks = stream.getTracks();
  const live = tracks.filter(isLiveTrack);
  const removed = tracks.length - live.length;
  tracks
    .filter((track) => !isLiveTrack(track))
    .forEach((track) => {
      try {
        track.stop();
      } catch {
        // Cleanup must continue even if a browser track rejects stop().
      }
    });
  const normalized =
    removed > 0 && typeof MediaStream === "function" ? new MediaStream(live) : stream;
  return { stream: normalized, removed };
}
