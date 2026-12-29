import { cleanupSafely } from "@src/support/safeRun";
import { reportWarning } from "@src/support/report";
import type { WarningHandler } from "@src/support/types";

export interface MixedAudio {
  track: MediaStreamTrack | null;
  context: AudioContext | null;
}

/** Closes a context and disconnects mixer sources without throwing. */
function releaseMixer(context: AudioContext | null, sources: AudioNode[]): void {
  sources.forEach((source) => cleanupSafely(() => source.disconnect()));
  if (context !== null) cleanupSafely(() => void context.close().catch(() => {}));
}

/** Mixes multiple tracks through Web Audio, falling back to the first track on failure. */
function mixWithAudioContext(tracks: MediaStreamTrack[], onWarning?: WarningHandler): MixedAudio {
  let mixed: MixedAudio = { track: tracks[0] ?? null, context: null };
  let context: AudioContext | null = null;
  const sources: AudioNode[] = [];

  try {
    const activeContext = new AudioContext();
    context = activeContext;
    const destination = activeContext.createMediaStreamDestination();

    tracks.forEach((track) => {
      const source = activeContext.createMediaStreamSource(new MediaStream([track]));
      sources.push(source);
      source.connect(destination);
    });

    const track = destination.stream.getAudioTracks()[0];
    if (!track) {
      throw new Error("Audio mixer produced no output track");
    }
    mixed = { track, context: activeContext };
  } catch (error) {
    const dropped = tracks.slice(1);
    dropped.forEach((track) => cleanupSafely(() => track.stop()));
    releaseMixer(context, sources);
    reportWarning(
      "mixer-fallback",
      `Failed to mix audio tracks; using only the first audio track and dropping ${dropped.length} track(s)`,
      error,
      onWarning,
    );
  }

  return mixed;
}

/** Mixes system and microphone audio tracks into a single track. */
export function mixAudioTracks(tracks: MediaStreamTrack[], onWarning?: WarningHandler): MixedAudio {
  let mixed: MixedAudio;

  if (tracks.length === 0) {
    mixed = { track: null, context: null };
  } else if (tracks.length === 1) {
    mixed = { track: tracks[0] ?? null, context: null };
  } else {
    mixed = mixWithAudioContext(tracks, onWarning);
  }

  return mixed;
}
