import { afterEach, vi } from "vitest";

/** Resets mocks, globals and DOM state after each test. */
export function cleanupAfterEach(): void {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.resetAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    if (typeof document !== "undefined") {
      document.body.replaceChildren();
    }
  });
}
