import { DEFAULT_AUDIO_GAIN } from "@src/settings";
import { cleanupSafely } from "@src/support/safeRun";
import { reportWarning } from "@src/support/report";
import type { WarningHandler } from "@src/support/types";
import { RECORDER_WARNING_FACTORIES } from "@src/support/warnings";

export interface MixedAudio {
  track: MediaStreamTrack | null;
  context: AudioContext | null;
}

const LIMITER_THRESHOLD_DB = -3;
const LIMITER_RATIO = 20;
const LIMITER_ATTACK_SECONDS = 0.003;
const LIMITER_RELEASE_SECONDS = 0.25;

/** Closes a context and disconnects mixer sources without throwing. */
function releaseMixer(context: AudioContext | null, sources: AudioNode[]): void {
  sources.forEach((source) => cleanupSafely(() => source.disconnect()));
  if (context !== null) cleanupSafely(() => void context.close().catch(() => {}));
}

/** Configures the compressor as a peak limiter to prevent full-scale overshoots. */
function createLimiter(context: AudioContext): DynamicsCompressorNode {
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = LIMITER_THRESHOLD_DB;
  limiter.knee.value = 0;
  limiter.ratio.value = LIMITER_RATIO;
  limiter.attack.value = LIMITER_ATTACK_SECONDS;
  limiter.release.value = LIMITER_RELEASE_SECONDS;
  return limiter;
}

/** Connects every track into the master bus and returns the processed track. */
function routeAudio(
  context: AudioContext,
  tracks: MediaStreamTrack[],
  gain: number,
  sources: AudioNode[],
): MediaStreamTrack | null {
  const destination = context.createMediaStreamDestination();
  const master = context.createGain();
  master.gain.value = gain;
  const limiter = createLimiter(context);
  master.connect(limiter);
  limiter.connect(destination);
  tracks.forEach((track) => {
    const source = context.createMediaStreamSource(new MediaStream([track]));
    sources.push(source);
    source.connect(master);
  });
  return destination.stream.getAudioTracks()[0] ?? null;
}

/** Routes all tracks through gain and limiter nodes, falling back to the first track. */
function mixWithAudioContext(
  tracks: MediaStreamTrack[],
  onWarning: WarningHandler | undefined,
  gain: number,
): MixedAudio {
  let mixed: MixedAudio = { track: tracks[0] ?? null, context: null };
  let context: AudioContext | null = null;
  const sources: AudioNode[] = [];
  try {
    const activeContext = new AudioContext();
    context = activeContext;
    const track = routeAudio(activeContext, tracks, gain, sources);
    if (track === null) throw new Error("Audio mixer produced no output track");
    mixed = { track, context: activeContext };
  } catch (error) {
    const dropped = tracks.slice(1);
    dropped.forEach((track) => cleanupSafely(() => track.stop()));
    releaseMixer(context, sources);
    if (tracks.length > 1) {
      reportWarning(RECORDER_WARNING_FACTORIES["mixer-fallback"](dropped.length, error), onWarning);
    }
  }
  return mixed;
}

/** Routes captured tracks through the audio gain/limiter chain into one track. */
export function mixAudioTracks(
  tracks: MediaStreamTrack[],
  onWarning?: WarningHandler,
  gain = DEFAULT_AUDIO_GAIN,
): MixedAudio {
  let mixed: MixedAudio;
  if (tracks.length === 0) {
    mixed = { track: null, context: null };
  } else {
    mixed = mixWithAudioContext(tracks, onWarning, gain);
  }
  return mixed;
}
