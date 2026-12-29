import { vi, type Mock } from "vitest";

import type { ControllerSessionCallbacks } from "@src/controller/callbacks";

export interface FakeSession {
  start: Mock<(...args: unknown[]) => Promise<boolean>>;
  stop: Mock<() => Promise<void>>;
  pause: Mock<() => void>;
  resume: Mock<() => void>;
  setMicrophoneMuted: Mock<(muted: boolean) => void>;
  dispose: Mock<() => void>;
}

export interface SessionHarness {
  session: FakeSession;
  create: (options: ControllerSessionCallbacks) => FakeSession;
  getCallbacks: () => ControllerSessionCallbacks;
}

/** Creates a fake recorder session and captures its callbacks. */
export function createSessionHarness(): SessionHarness {
  let captured: ControllerSessionCallbacks | null = null;
  const session = {
    start: vi.fn().mockResolvedValue(true),
    stop: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
    resume: vi.fn(),
    setMicrophoneMuted: vi.fn(),
    dispose: vi.fn(),
  } as FakeSession;

  return {
    session,
    create: (options: ControllerSessionCallbacks) => {
      captured = options;
      return session;
    },
    getCallbacks: () => captured as ControllerSessionCallbacks,
  };
}
