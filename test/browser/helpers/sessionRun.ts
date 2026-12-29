import type { Page } from "@playwright/test";

import { runRecordingInBrowser } from "./runRecordingInBrowser";
import type { SessionRunOptions, SessionRunOutcome } from "./sessionTypes";

/** Runs a recorder session inside the browser against the current dist build. */
export async function runSession(
  page: Page,
  options: SessionRunOptions = {},
): Promise<SessionRunOutcome> {
  return page.evaluate(runRecordingInBrowser, options);
}
