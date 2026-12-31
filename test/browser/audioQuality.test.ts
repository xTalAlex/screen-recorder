import { expect, test } from "@playwright/test";

import { supportsWebCodecsAudio } from "./helpers/browserSupport";
import { cleanupFakeCapture } from "./helpers/cleanupFakeCapture";
import { runAudioQualityCheck, type AudioQualityOutcome } from "./helpers/runAudioQualityCheck";
import { installStereoAudioCapture } from "./helpers/stereoAudioCapture";

/** Rejects clipping and periodic click defects while tolerating isolated scheduling glitches. */
function expectCleanSignal(outcome: AudioQualityOutcome): void {
  expect(outcome.peak).toBeLessThan(0.99);
  expect(outcome.clickRate).toBeLessThan(25);
}

test.describe("WebCodecs audio quality", () => {
  test.afterEach(async ({ page }) => {
    await cleanupFakeCapture(page);
  });

  test("encodes stereo tones without resampler crackle", async ({ page }) => {
    const audioReady = await installStereoAudioCapture(page);
    test.skip(!audioReady, "AudioContext is unavailable in this browser environment");
    test.skip(!(await supportsWebCodecsAudio(page)), "browser cannot encode WebCodecs audio");
    const outcome = await runAudioQualityCheck(page);

    test.skip(
      outcome.warnings.includes("audio-context-resume-failed"),
      "AudioContext cannot resume in this browser environment",
    );
    expect(outcome.error).toBeNull();
    expect(outcome.warnings).not.toContain("media-recorder-fallback");
    expect(outcome.mimeType).toMatch(/^video\/(webm|mp4)/);
    expect(outcome.channels).toBe(2);
    expect(outcome.sampleRate).toBe(48_000);
    expect(outcome.channelRms[0]).toBeGreaterThan(0.01);
    expect(outcome.channelRms[1]).toBeGreaterThan(0.01);
    expect(Math.abs(outcome.correlation ?? 1)).toBeLessThan(0.2);
    expectCleanSignal(outcome);
  });

  test("downmixes to mono inside Web Audio when audioOutputStereo is false", async ({ page }) => {
    const audioReady = await installStereoAudioCapture(page);
    test.skip(!audioReady, "AudioContext is unavailable in this browser environment");
    test.skip(!(await supportsWebCodecsAudio(page)), "browser cannot encode WebCodecs audio");
    const outcome = await runAudioQualityCheck(page, {
      settings: { audioOutputStereo: false },
    });

    test.skip(
      outcome.warnings.includes("audio-context-resume-failed"),
      "AudioContext cannot resume in this browser environment",
    );
    expect(outcome.error).toBeNull();
    expect(outcome.warnings).not.toContain("media-recorder-fallback");
    expect([1, 2]).toContain(outcome.channels);
    if (outcome.channels === 2) {
      expect(Math.abs(outcome.correlation ?? 0)).toBeGreaterThan(0.99);
    }
    expect(outcome.channelRms[0]).toBeGreaterThan(0.01);
    expectCleanSignal(outcome);
  });
});
