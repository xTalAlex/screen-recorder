import { describe, expect, it } from "vitest";

import { mapSessionStatus } from "@src/controller/state";

describe("controller status mapping", () => {
  it("maps session statuses into controller lifecycle states", () => {
    expect(mapSessionStatus("idle", "idle")).toBe("idle");
    expect(mapSessionStatus("beginning", "idle")).toBe("requesting");
    expect(mapSessionStatus("recording", "requesting")).toBe("recording");
    expect(mapSessionStatus("paused", "recording")).toBe("paused");
    expect(mapSessionStatus("ending", "paused")).toBe("stopping");
    expect(mapSessionStatus("disposed", "recording")).toBe("disposed");
    expect(mapSessionStatus("idle", "stopped")).toBe("stopped");
    expect(mapSessionStatus("idle", "error")).toBe("error");
    expect(mapSessionStatus("idle", "disposed")).toBe("disposed");
  });
});
