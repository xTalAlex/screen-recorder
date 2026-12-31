import { expect, test } from "@playwright/test";

import { supportsVideoEncoding } from "./helpers/browserSupport";
import { cleanupFakeCapture } from "./helpers/cleanupFakeCapture";
import { runAudioQualityCheck } from "./helpers/runAudioQualityCheck";
import { installStereoAudioCapture } from "./helpers/stereoAudioCapture";

test.describe("WebCodecs audio quality", () => {
  test.afterEach(async ({ page }) => {
    await cleanupFakeCapture(page);
  });

  test("encodes stereo tones without resampler crackle", async ({ page }) => {
    await installStereoAudioCapture(page);
    test.skip(!(await supportsVideoEncoding(page)), "browser build cannot encode video");
    const outcome = await runAudioQualityCheck(page);

    expect(outcome.error).toBeNull();
    expect(outcome.warnings).not.toContain("media-recorder-fallback");
    expect(outcome.mimeType).toMatch(/^video\/(webm|mp4)/);
    expect(outcome.channels).toBe(2);
    expect(outcome.sampleRate).toBe(48_000);
    expect(outcome.channelRms[0]).toBeGreaterThan(0.01);
    expect(outcome.channelRms[1]).toBeGreaterThan(0.01);
    expect(outcome.peak).toBeLessThan(0.99);
    expect(Math.abs(outcome.correlation ?? 1)).toBeLessThan(0.2);
    expect(outcome.maxDeltaRatio).toBeLessThan(0.15);
    expect(outcome.highFrequencyRatio).toBeLessThan(0.025);
  });

  test("downmixes to mono inside Web Audio when audioOutputStereo is false", async ({ page }) => {
    await installStereoAudioCapture(page);
    test.skip(!(await supportsVideoEncoding(page)), "browser build cannot encode video");
    const outcome = await runAudioQualityCheck(page, {
      settings: { audioOutputStereo: false },
    });

    expect(outcome.error).toBeNull();
    expect(outcome.warnings).not.toContain("media-recorder-fallback");
    expect(outcome.channels).toBe(1);
    expect(outcome.channelRms[0]).toBeGreaterThan(0.01);
    expect(outcome.peak).toBeLessThan(0.99);
    expect(outcome.maxDeltaRatio).toBeLessThan(0.15);
    expect(outcome.highFrequencyRatio).toBeLessThan(0.025);
  });
});
