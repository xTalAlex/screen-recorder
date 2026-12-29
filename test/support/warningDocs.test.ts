import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { RECORDER_WARNING_CODES } from "@src/support/warnings";

describe("warning documentation", () => {
  it("documents every supported warning code", () => {
    const apiReference = readFileSync(resolve(process.cwd(), "docs/api.md"), "utf8");

    RECORDER_WARNING_CODES.forEach((code) => {
      expect(apiReference).toContain(`\`${code}\``);
    });
  });
});
