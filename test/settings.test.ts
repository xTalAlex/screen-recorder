import { describe, expect, it } from "vitest";

import {
  AUTO_STOP_SIZE_RATIO,
  DEFAULT_MAX_DURATION_MS,
  DEFAULT_SIZE_BUDGET_BYTES,
} from "../src/settings";

describe("recorder settings", () => {
  it("defines default recording limits", () => {
    expect(DEFAULT_MAX_DURATION_MS).toBe(10 * 60 * 1000);
    expect(DEFAULT_SIZE_BUDGET_BYTES).toBe(50 * 1024 * 1024);
  });

  it("uses 90% of the budget as auto-stop threshold", () => {
    expect(AUTO_STOP_SIZE_RATIO).toBe(0.9);
  });
});
