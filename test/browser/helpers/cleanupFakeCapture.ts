import type { Page } from "@playwright/test";

import type { CleanupHolder } from "./fakeCaptureTypes";

/** Stops the fake capture tracks and timers created for the test. */
export async function cleanupFakeCapture(page: Page): Promise<void> {
  await page.evaluate(() => {
    (globalThis as unknown as CleanupHolder).__fakeCaptureCleanup?.();
  });
}
