interface MixedAudio {
  track: MediaStreamTrack | null;
  context: AudioContext | null;
}

/** Mixes system and microphone audio tracks into a single track. */
export function mixAudioTracks(tracks: MediaStreamTrack[]): MixedAudio {
  let mixed: MixedAudio;

  if (tracks.length === 0) {
    mixed = { track: null, context: null };
  } else if (tracks.length === 1) {
    mixed = { track: tracks[0], context: null };
  } else {
    try {
      const context = new AudioContext();
      const destination = context.createMediaStreamDestination();

      tracks.forEach((track) => {
        const source = context.createMediaStreamSource(new MediaStream([track]));
        source.connect(destination);
      });

      mixed = {
        track: destination.stream.getAudioTracks()[0] ?? null,
        context,
      };
    } catch (error) {
      console.warn("Failed to mix audio tracks, using first track", error);
      mixed = { track: tracks[0], context: null };
    }
  }

  return mixed;
}
