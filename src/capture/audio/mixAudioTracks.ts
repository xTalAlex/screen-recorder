import { createAudioContext, releaseAudioGraph, routeAudio } from "@src/capture/audio/audioGraph";
import { DEFAULT_AUDIO_GAIN, DEFAULT_AUDIO_OUTPUT_STEREO } from "@src/settings";
import { cleanupSafely } from "@src/support/safeRun";
import { reportWarning } from "@src/support/report";
import type { WarningHandler } from "@src/support/types";
import { RECORDER_WARNING_FACTORIES } from "@src/support/warnings";

export interface MixedAudio {
  track: MediaStreamTrack | null;
  context: AudioContext | null;
}

/** Routes all tracks through gain and limiter nodes, falling back to the first track. */
function mixWithAudioContext(
  tracks: MediaStreamTrack[],
  onWarning: WarningHandler | undefined,
  gain: number,
  stereo: boolean,
): MixedAudio {
  let mixed: MixedAudio = { track: tracks[0] ?? null, context: null };
  let context: AudioContext | null = null;
  const sources: AudioNode[] = [];
  try {
    const activeContext = createAudioContext();
    context = activeContext;
    const track = routeAudio(activeContext, tracks, gain, stereo ? 2 : 1, sources);
    if (track === null) throw new Error("Audio mixer produced no output track");
    mixed = { track, context: activeContext };
  } catch (error) {
    const dropped = tracks.slice(1);
    dropped.forEach((track) => cleanupSafely(() => track.stop()));
    releaseAudioGraph(context, sources);
    if (tracks.length > 1) {
      reportWarning(RECORDER_WARNING_FACTORIES["mixer-fallback"](dropped.length, error), onWarning);
    }
  }
  return mixed;
}

/** Routes captured tracks through gain, limiter and output layout into one track. */
export function mixAudioTracks(
  tracks: MediaStreamTrack[],
  onWarning?: WarningHandler,
  gain = DEFAULT_AUDIO_GAIN,
  stereo = DEFAULT_AUDIO_OUTPUT_STEREO,
): MixedAudio {
  let mixed: MixedAudio;
  if (tracks.length === 0) {
    mixed = { track: null, context: null };
  } else {
    mixed = mixWithAudioContext(tracks, onWarning, gain, stereo);
  }
  return mixed;
}
