import type { Page } from "@playwright/test";

/** Resizes the canvas-backed fake capture after a delay during recording. */
export async function scheduleFakeCaptureResize(
  page: Page,
  afterMs: number,
  width: number,
  height: number,
): Promise<void> {
  await page.evaluate(
    ({ afterMs, width, height }) => {
      window.setTimeout(() => {
        const canvas = document.querySelector("canvas");
        if (canvas instanceof HTMLCanvasElement) {
          canvas.width = width;
          canvas.height = height;
        }
      }, afterMs);
    },
    { afterMs, width, height },
  );
}
