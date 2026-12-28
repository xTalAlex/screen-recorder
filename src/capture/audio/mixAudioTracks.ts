export interface MixedAudio {
  track: MediaStreamTrack | null;
  context: AudioContext | null;
}

/** Mixes multiple tracks through Web Audio, falling back to the first track on failure. */
function mixWithAudioContext(tracks: MediaStreamTrack[]): MixedAudio {
  let mixed: MixedAudio = { track: tracks[0], context: null };
  let context: AudioContext | null = null;

  try {
    const activeContext = new AudioContext();
    context = activeContext;
    const destination = activeContext.createMediaStreamDestination();

    tracks.forEach((track) => {
      const source = activeContext.createMediaStreamSource(new MediaStream([track]));
      source.connect(destination);
    });

    const track = destination.stream.getAudioTracks()[0];
    if (!track) {
      throw new Error("Audio mixer produced no output track");
    }
    mixed = { track, context: activeContext };
  } catch (error) {
    console.warn("Failed to mix audio tracks, using first track", error);
    context?.close().catch(() => {});
  }

  return mixed;
}

/** Mixes system and microphone audio tracks into a single track. */
export function mixAudioTracks(tracks: MediaStreamTrack[]): MixedAudio {
  let mixed: MixedAudio;

  if (tracks.length === 0) {
    mixed = { track: null, context: null };
  } else if (tracks.length === 1) {
    mixed = { track: tracks[0], context: null };
  } else {
    mixed = mixWithAudioContext(tracks);
  }

  return mixed;
}
