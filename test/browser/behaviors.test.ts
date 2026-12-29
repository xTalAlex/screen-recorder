import { expect, test } from "@playwright/test";

import { supportsVideoEncoding } from "./helpers/browserSupport";
import { cleanupFakeCapture, installFakeCapture } from "./helpers/fakeCapture";
import { runSession } from "./helpers/sessionRun";

test.describe("browser recording behaviors", () => {
  test.afterEach(async ({ page }) => {
    await cleanupFakeCapture(page);
  });

  test("mixes system audio and microphone without silent warnings", async ({ page }) => {
    await installFakeCapture(page, { audio: true, microphone: true });
    test.skip(!(await supportsVideoEncoding(page)), "browser build cannot encode video");
    const outcome = await runSession(page, { durationMs: 500 });

    expect(outcome.started).toBe(true);
    expect(outcome.micError).toBeNull();
    expect(outcome.result?.size).toBeGreaterThan(0);
    expect(outcome.warnings.map((warning) => warning.message)).not.toContain(
      "Screen recording has no audio; the recording will be silent",
    );
  });

  test("reports optional microphone denial but keeps recording", async ({ page }) => {
    await installFakeCapture(page, { audio: true });
    test.skip(!(await supportsVideoEncoding(page)), "browser build cannot encode video");
    const outcome = await runSession(page, { durationMs: 500 });

    expect(outcome.started).toBe(true);
    expect(outcome.micError?.code).toBe("permission-denied");
    expect(outcome.result?.size).toBeGreaterThan(0);
  });

  test("rejects start when the microphone is required but denied", async ({ page }) => {
    test.fail(true, "Known bug: start() resolves false on required microphone denial");
    await installFakeCapture(page);
    const outcome = await runSession(page, { start: { requireMicrophone: true } });

    expect(outcome.started).toBe(false);
    expect(outcome.stopError?.code).toBe("permission-denied");
    expect(outcome.result).toBeNull();
  });

  test("auto-stops at maxDurationMs", async ({ page }) => {
    await installFakeCapture(page);
    test.skip(!(await supportsVideoEncoding(page)), "browser build cannot encode video");
    const outcome = await runSession(page, {
      settings: { maxDurationMs: 500 },
      start: { microphone: false },
      waitForAutoStop: true,
      timeoutMs: 4000,
    });

    expect(outcome.stopError).toBeNull();
    expect(outcome.result?.size).toBeGreaterThan(0);
    expect(outcome.result?.durationMs).toBeLessThan(2500);
    expect(outcome.status).toBe("idle");
  });

  test("auto-stops when the size budget is reached", async ({ page }) => {
    await installFakeCapture(page);
    test.skip(!(await supportsVideoEncoding(page)), "browser build cannot encode video");
    const outcome = await runSession(page, {
      settings: { sizeBudgetBytes: 20_000 },
      start: { microphone: false },
      waitForAutoStop: true,
      timeoutMs: 6000,
    });

    expect(outcome.stopError).toBeNull();
    expect(outcome.result?.size).toBeGreaterThan(0);
    expect(outcome.result?.size).toBeLessThan(60_000);
    expect(outcome.status).toBe("idle");
  });
});
