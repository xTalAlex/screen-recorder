import type { Page } from "@playwright/test";

import { analyzeAudioProbe, type AudioQualityMetrics } from "./analyzeAudioProbe";
import {
  recordAudioProbe,
  type AudioProbeResult,
  type AudioQualityOptions,
} from "./recordAudioProbe";

export type AudioQualityOutcome = AudioProbeResult & AudioQualityMetrics;

/** Records the fake stereo tones and returns decoded audio quality metrics. */
export async function runAudioQualityCheck(
  page: Page,
  options: AudioQualityOptions = {},
): Promise<AudioQualityOutcome> {
  const probe = await page.evaluate(recordAudioProbe, options);
  if (probe.channels === 0) {
    return {
      ...probe,
      peak: 0,
      maxDeltaRatio: 0,
      highFrequencyRatio: 0,
      correlation: null,
      channelRms: [],
    };
  }
  const metrics = await page.evaluate(analyzeAudioProbe);
  return { ...probe, ...metrics };
}
