import { expect, test } from "@playwright/test";

import { supportsMediaRecorder, supportsVideoEncoding } from "./helpers/browserSupport";
import { cleanupFakeCapture } from "./helpers/cleanupFakeCapture";
import { installFakeCapture } from "./helpers/fakeCapture";
import { runSession } from "./helpers/sessionRun";

test.describe("browser recording lifecycle", () => {
  test.afterEach(async ({ page }) => {
    await cleanupFakeCapture(page);
  });

  test("keeps a recording when the browser ends screen sharing", async ({ page }) => {
    await installFakeCapture(page);
    const supported = await supportsVideoEncoding(page);
    test.skip(!supported, "Browser lacks supported WebCodecs or MediaRecorder video encoding");
    const outcome = await runSession(page, {
      start: { microphone: false },
      endScreenShareAfterMs: 250,
      waitForAutoStop: true,
      timeoutMs: 4000,
    });

    expect(outcome.started).toBe(true);
    expect(outcome.error).toBeNull();
    expect(outcome.stopError).toBeNull();
    expect(outcome.result?.size).toBeGreaterThan(0);
    expect(outcome.status).toBe("idle");
  });

  test("keeps MediaRecorder chunks when the browser ends screen sharing", async ({ page }) => {
    await installFakeCapture(page);
    const supported = await supportsMediaRecorder(page);
    test.skip(!supported, "Browser lacks a supported MediaRecorder video MIME type");
    const outcome = await runSession(page, {
      fallback: true,
      start: { microphone: false },
      endScreenShareAfterMs: 250,
      waitForAutoStop: true,
      timeoutMs: 4000,
    });

    expect(outcome.started).toBe(true);
    expect(outcome.error).toBeNull();
    expect(outcome.stopError).toBeNull();
    expect(outcome.result?.size).toBeGreaterThan(0);
    expect(outcome.status).toBe("idle");
  });

  test("pauses and resumes without counting paused time in the result", async ({ page }) => {
    await installFakeCapture(page);
    const supported = await supportsVideoEncoding(page);
    test.skip(!supported, "Browser lacks supported WebCodecs or MediaRecorder video encoding");
    const outcome = await runSession(page, {
      start: { microphone: false },
      pauseAfterMs: 100,
      pauseDurationMs: 700,
      durationMs: 250,
    });

    expect(outcome.started).toBe(true);
    expect(outcome.stopError).toBeNull();
    expect(outcome.result?.size).toBeGreaterThan(0);
    expect(outcome.result?.durationMs).toBeGreaterThan(100);
    expect(outcome.result?.durationMs).toBeLessThan(800);
  });
});
