import { expect, test } from "@playwright/test";

import { cleanupFakeCapture } from "./helpers/cleanupFakeCapture";
import { installFakeCapture } from "./helpers/fakeCapture";
import { runSession } from "./helpers/sessionRun";

test.describe("browser recording validation", () => {
  test.afterEach(async ({ page }) => {
    await cleanupFakeCapture(page);
  });

  test("rejects contradictory microphone options without starting capture", async ({ page }) => {
    await installFakeCapture(page);
    const outcome = await runSession(page, {
      start: { microphone: false, requireMicrophone: true },
    });

    expect(outcome.started).toBe(false);
    expect(outcome.stopError?.name).toBe("RangeError");
    expect(outcome.status).toBe("idle");
  });
});
