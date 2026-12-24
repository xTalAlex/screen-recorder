import type { SessionStatus } from "@src/session/status";

/** High-level lifecycle status exposed by the recorder controller. */
export type RecorderControllerStatus =
  "idle" | "requesting" | "recording" | "paused" | "stopping" | "stopped" | "error" | "disposed";

/** Allowed lifecycle transitions between controller statuses. */
export const CONTROLLER_STATUS_TRANSITIONS: Readonly<
  Record<RecorderControllerStatus, readonly RecorderControllerStatus[]>
> = {
  idle: ["requesting", "error", "disposed"],
  requesting: ["recording", "idle", "error", "disposed"],
  recording: ["paused", "stopping", "disposed"],
  paused: ["recording", "stopping", "disposed"],
  stopping: ["stopped", "error", "idle", "disposed"],
  stopped: ["requesting", "idle", "disposed"],
  error: ["requesting", "idle", "disposed"],
  disposed: [],
};

/** Minimal controller state required to read and transition its status. */
export interface ControllerStatusOwner {
  status: RecorderControllerStatus;
}

/** Checks whether the controller has been permanently disposed. */
export function isControllerDisposed(state: ControllerStatusOwner): boolean {
  return state.status === "disposed";
}

/** Checks whether a status change is allowed, including no-op transitions. */
export function canTransitionControllerStatus(
  from: RecorderControllerStatus,
  to: RecorderControllerStatus,
): boolean {
  return from === to || CONTROLLER_STATUS_TRANSITIONS[from].includes(to);
}

/** Validates a status transition and updates the state status. */
export function transitionControllerStatus(
  state: ControllerStatusOwner,
  status: RecorderControllerStatus,
): void {
  if (!canTransitionControllerStatus(state.status, status)) {
    throw new Error(`Invalid controller status transition: ${state.status} -> ${status}`);
  }
  state.status = status;
}

/** Maps a session status into the controller lifecycle, preserving terminal outcomes. */
export function mapSessionStatus(
  sessionStatus: SessionStatus,
  current: RecorderControllerStatus,
): RecorderControllerStatus {
  let status = current;
  if (sessionStatus === "beginning") {
    status = "requesting";
  } else if (sessionStatus === "recording") {
    status = "recording";
  } else if (sessionStatus === "paused") {
    status = "paused";
  } else if (sessionStatus === "ending") {
    status = "stopping";
  } else if (sessionStatus === "disposed") {
    status = "disposed";
  } else if (current !== "stopped" && current !== "error" && current !== "disposed") {
    status = "idle";
  }
  return status;
}
