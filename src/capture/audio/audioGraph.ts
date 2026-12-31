import { cleanupSafely } from "@src/support/safeRun";

const AUDIO_SAMPLE_RATE = 48_000;
const LIMITER_THRESHOLD_DB = -3;
const LIMITER_RATIO = 20;
const LIMITER_ATTACK_SECONDS = 0.003;
const LIMITER_RELEASE_SECONDS = 0.25;

/** Closes a context and disconnects mixer sources without throwing. */
export function releaseAudioGraph(context: AudioContext | null, sources: AudioNode[]): void {
  sources.forEach((source) => cleanupSafely(() => source.disconnect()));
  if (context !== null) cleanupSafely(() => void context.close().catch(() => {}));
}

/** Creates a 48 kHz context so captured audio needs no resampling before encoding. */
export function createAudioContext(): AudioContext {
  let context: AudioContext;
  try {
    context = new AudioContext({ sampleRate: AUDIO_SAMPLE_RATE });
  } catch {
    context = new AudioContext();
  }
  return context;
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
export function routeAudio(
  context: AudioContext,
  tracks: MediaStreamTrack[],
  gain: number,
  channelCount: number,
  sources: AudioNode[],
): MediaStreamTrack | null {
  const destination = context.createMediaStreamDestination();
  destination.channelCount = channelCount;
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
