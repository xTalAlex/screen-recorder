import { expect, test } from "@playwright/test";

import { supportsMediaRecorder, supportsVideoEncoding } from "./helpers/browserSupport";
import { cleanupFakeCapture } from "./helpers/cleanupFakeCapture";
import { installFakeCapture } from "./helpers/fakeCapture";
import { runSession } from "./helpers/sessionRun";

test.describe("browser recording smoke", () => {
  test.afterEach(async ({ page }) => {
    await cleanupFakeCapture(page);
  });

  test("records video with the WebCodecs path and scales to the configured bounds", async ({
    page,
  }) => {
    await installFakeCapture(page, { width: 1600, height: 900 });
    test.skip(!(await supportsVideoEncoding(page)), "browser build cannot encode video");
    const outcome = await runSession(page, { start: { microphone: false } });

    expect(outcome.started).toBe(true);
    expect(outcome.stopError).toBeNull();
    expect(outcome.error).toBeNull();
    expect(outcome.result?.size).toBeGreaterThan(1000);
    expect(outcome.result?.mimeType).toMatch(/^video\/(webm|mp4)/);
    expect(outcome.result?.durationMs).toBeGreaterThan(200);
    expect(outcome.result?.width).toBe(1280);
    expect(outcome.result?.height).toBe(720);
    expect(outcome.warnings.some((warning) => warning.code === "media-recorder-fallback")).toBe(
      false,
    );
  });

  test("records video with the MediaRecorder fallback when WebCodecs is unavailable", async ({
    page,
  }) => {
    await installFakeCapture(page);
    test.skip(!(await supportsMediaRecorder(page)), "browser build cannot encode video");
    const outcome = await runSession(page, {
      fallback: true,
      start: { microphone: false },
      durationMs: 700,
    });

    expect(outcome.started).toBe(true);
    expect(outcome.stopError).toBeNull();
    expect(outcome.result?.size).toBeGreaterThan(1000);
    expect(outcome.result?.mimeType).toMatch(/^video\/(webm|mp4)/);
    expect(outcome.result?.durationMs).toBeGreaterThan(200);
  });
});
