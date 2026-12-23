import type { RecorderSettings } from "@src/settings";

type Mediabunny = typeof import("mediabunny");

/** Audio transform shared by codec probing and encoded audio sources. */
export const AUDIO_ENCODING = {
  numberOfChannels: 1,
  sampleRate: 48_000,
} as const;

/** Builds the high-quality variable-bitrate video quality config. */
export function createVideoQuality(mediabunny: Mediabunny) {
  return new mediabunny.Quality({
    quality: "high",
    bitrateMode: "variable",
  });
}

/** Builds the audio quality config from the configured bitrate. */
export function createAudioQuality(
  mediabunny: Mediabunny,
  settings: RecorderSettings,
) {
  return new mediabunny.Quality({ bitrate: settings.audioBitrateBps });
}
