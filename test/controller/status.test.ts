import { describe, expect, it } from "vitest";

import {
  canTransitionControllerStatus,
  CONTROLLER_STATUS_TRANSITIONS,
  mapSessionStatus,
  transitionControllerStatus,
  type RecorderControllerStatus,
} from "@src/controller/status";

describe("controller status", () => {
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

  it("exposes allowed controller transitions", () => {
    expect(CONTROLLER_STATUS_TRANSITIONS.idle).toEqual(["requesting", "error", "disposed"]);
    expect(CONTROLLER_STATUS_TRANSITIONS.recording).toEqual(["paused", "stopping", "disposed"]);
    expect(CONTROLLER_STATUS_TRANSITIONS.stopping).toEqual([
      "stopped",
      "error",
      "idle",
      "disposed",
    ]);
    expect(canTransitionControllerStatus("idle", "requesting")).toBe(true);
    expect(canTransitionControllerStatus("idle", "recording")).toBe(false);
    expect(canTransitionControllerStatus("recording", "recording")).toBe(true);
  });

  it("updates valid transitions and rejects invalid ones", () => {
    const state: { status: RecorderControllerStatus } = { status: "idle" };

    transitionControllerStatus(state, "requesting");
    expect(state.status).toBe("requesting");
    expect(() => transitionControllerStatus(state, "paused")).toThrow(
      "Invalid controller status transition: requesting -> paused",
    );
    expect(state.status).toBe("requesting");
  });
});
