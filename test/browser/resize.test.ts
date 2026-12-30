import { expect, test } from "@playwright/test";

import { supportsVideoEncoding } from "./helpers/browserSupport";
import { cleanupFakeCapture } from "./helpers/cleanupFakeCapture";
import { installFakeCapture } from "./helpers/fakeCapture";
import { scheduleFakeCaptureResize } from "./helpers/scheduleFakeCaptureResize";
import { runSession } from "./helpers/sessionRun";

test.describe("browser recording resize", () => {
  test.afterEach(async ({ page }) => {
    await cleanupFakeCapture(page);
  });

  test("letterboxes a capture that switches to a portrait viewport", async ({ page }) => {
    await installFakeCapture(page, { width: 640, height: 360 });
    test.skip(!(await supportsVideoEncoding(page)), "browser build cannot encode video");
    await scheduleFakeCaptureResize(page, 300, 360, 640);

    const outcome = await runSession(page, { start: { microphone: false }, durationMs: 1100 });

    expect(outcome.started).toBe(true);
    expect(outcome.error).toBeNull();
    expect(outcome.stopError).toBeNull();
    expect(outcome.status).toBe("idle");
    expect(outcome.result?.size).toBeGreaterThan(1000);
    expect(outcome.result?.width).toBe(640);
    expect(outcome.result?.height).toBe(360);
    expect(outcome.warnings.some((warning) => warning.code === "media-recorder-fallback")).toBe(
      false,
    );
  });
});
