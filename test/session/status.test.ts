import { describe, expect, it, vi } from "vitest";

import {
  canTransitionSessionStatus,
  SESSION_STATUS_TRANSITIONS,
  transitionSessionStatus,
  type SessionStatus,
} from "@src/session/status";

describe("session status transitions", () => {
  it("exposes the allowed lifecycle transitions", () => {
    expect(SESSION_STATUS_TRANSITIONS.idle).toEqual(["beginning", "disposed"]);
    expect(SESSION_STATUS_TRANSITIONS.beginning).toEqual(["recording", "idle", "disposed"]);
    expect(SESSION_STATUS_TRANSITIONS.recording).toEqual(["paused", "ending", "disposed"]);
    expect(SESSION_STATUS_TRANSITIONS.paused).toEqual(["recording", "ending", "disposed"]);
    expect(SESSION_STATUS_TRANSITIONS.ending).toEqual(["idle", "disposed"]);
    expect(SESSION_STATUS_TRANSITIONS.disposed).toEqual([]);
    expect(canTransitionSessionStatus("idle", "beginning")).toBe(true);
    expect(canTransitionSessionStatus("idle", "paused")).toBe(false);
    expect(canTransitionSessionStatus("idle", "idle")).toBe(true);
  });

  it("updates status and notifies only when the status changes", () => {
    const onStateChange = vi.fn();
    const owner: { status: SessionStatus; onStateChange: (status: SessionStatus) => void } = {
      status: "idle",
      onStateChange,
    };

    transitionSessionStatus(owner, "beginning");
    expect(owner.status).toBe("beginning");
    expect(onStateChange).toHaveBeenCalledWith("beginning");

    transitionSessionStatus(owner, "beginning");
    expect(onStateChange).toHaveBeenCalledTimes(1);
  });

  it("rejects invalid transitions without changing state", () => {
    const onStateChange = vi.fn();
    const owner = { status: "idle" as SessionStatus, onStateChange };

    expect(() => transitionSessionStatus(owner, "paused")).toThrow(
      "Invalid session status transition: idle -> paused",
    );
    expect(owner.status).toBe("idle");
    expect(onStateChange).not.toHaveBeenCalled();
  });
});
