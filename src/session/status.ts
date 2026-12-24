/** Lifecycle status of a recorder session. */
export type SessionStatus = "idle" | "beginning" | "recording" | "paused" | "ending" | "disposed";

/** Allowed lifecycle transitions between session statuses. */
export const SESSION_STATUS_TRANSITIONS: Readonly<Record<SessionStatus, readonly SessionStatus[]>> =
  {
    idle: ["beginning", "disposed"],
    beginning: ["recording", "idle", "disposed"],
    recording: ["paused", "ending", "disposed"],
    paused: ["recording", "ending", "disposed"],
    ending: ["idle", "disposed"],
    disposed: [],
  };

/** Minimal session state required to read and transition its status. */
export interface SessionStatusOwner {
  status: SessionStatus;
  onStateChange(status: SessionStatus): void;
}

/** Reads the current status without TypeScript control-flow narrowing. */
export function getSessionStatus(state: SessionStatusOwner): SessionStatus {
  return state.status;
}

/** Checks whether a status change is allowed, including no-op transitions. */
export function canTransitionSessionStatus(from: SessionStatus, to: SessionStatus): boolean {
  return from === to || SESSION_STATUS_TRANSITIONS[from].includes(to);
}

/** Validates a status transition and notifies listeners when the status changes. */
export function transitionSessionStatus(state: SessionStatusOwner, status: SessionStatus): void {
  if (!canTransitionSessionStatus(state.status, status)) {
    throw new Error(`Invalid session status transition: ${state.status} -> ${status}`);
  }
  if (state.status !== status) {
    state.status = status;
    state.onStateChange(status);
  }
}
