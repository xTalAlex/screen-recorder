import { AUTO_STOP_SIZE_RATIO, type RecorderSettings } from "@src/settings";

type Mediabunny = typeof import("mediabunny");

const MIN_VIDEO_BITRATE_BPS = 100_000;
const MAX_VIDEO_BITRATE_BPS = 8_000_000;

/** Audio transform shared by codec probing and encoded audio sources. */
export const AUDIO_ENCODING = {
  numberOfChannels: 1,
  sampleRate: 48_000,
} as const;

/** Derives a video bitrate cap from the size budget and maximum duration. */
export function getVideoBitrateBps(settings: RecorderSettings): number {
  const durationSeconds = Math.max(1, settings.maxDurationMs / 1000);
  const budgetBits = settings.sizeBudgetBytes * 8 * AUTO_STOP_SIZE_RATIO;
  const videoBits = budgetBits - settings.audioBitrateBps * durationSeconds;
  const bitrate = Math.round(videoBits / durationSeconds);
  return Math.min(MAX_VIDEO_BITRATE_BPS, Math.max(MIN_VIDEO_BITRATE_BPS, bitrate));
}

/** Builds the budget-aware variable-bitrate video quality config. */
export function createVideoQuality(mediabunny: Mediabunny, settings: RecorderSettings) {
  return new mediabunny.Quality({
    bitrate: getVideoBitrateBps(settings),
    bitrateMode: "variable",
  });
}

/** Builds the audio quality config from the configured bitrate. */
export function createAudioQuality(mediabunny: Mediabunny, settings: RecorderSettings) {
  return new mediabunny.Quality({ bitrate: settings.audioBitrateBps });
}
