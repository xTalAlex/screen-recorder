interface MixedAudio {
  track: MediaStreamTrack | null;
  context: AudioContext | null;
}

/** Mixes system and microphone audio tracks into a single track. */
export function mixAudioTracks(tracks: MediaStreamTrack[]): MixedAudio {
  if (tracks.length === 0) return { track: null, context: null };
  if (tracks.length === 1) return { track: tracks[0], context: null };

  try {
    const context = new AudioContext();
    const destination = context.createMediaStreamDestination();

    tracks.forEach((track) => {
      const source = context.createMediaStreamSource(new MediaStream([track]));
      source.connect(destination);
    });

    return {
      track: destination.stream.getAudioTracks()[0] ?? null,
      context,
    };
  } catch (error) {
    console.warn("Failed to mix audio tracks, using first track", error);
    return { track: tracks[0], context: null };
  }
}
