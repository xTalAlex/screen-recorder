import { vi } from "vitest";

import type { ControllerSessionCallbacks } from "@src/controller/callbacks";
import type { RecordingResult } from "@src/recording/types";

export interface FakeSession {
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  resume: ReturnType<typeof vi.fn>;
  setMicrophoneMuted: ReturnType<typeof vi.fn>;
  dispose: ReturnType<typeof vi.fn>;
}

export interface SessionHarness {
  session: FakeSession;
  create: (options: ControllerSessionCallbacks) => FakeSession;
  getCallbacks: () => ControllerSessionCallbacks;
}

/** Creates a fake recorder session and captures its callbacks. */
export function createSessionHarness(): SessionHarness {
  let captured: ControllerSessionCallbacks | null = null;
  const session: FakeSession = {
    start: vi.fn().mockResolvedValue(true),
    stop: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
    resume: vi.fn(),
    setMicrophoneMuted: vi.fn(),
    dispose: vi.fn(),
  };

  return {
    session,
    create: (options: ControllerSessionCallbacks) => {
      captured = options;
      return session;
    },
    getCallbacks: () => captured as ControllerSessionCallbacks,
  };
}

/** Creates a recording result fixture. */
export function createRecordingResult(durationMs = 4_000): RecordingResult {
  return {
    blob: new Blob(["video"], { type: "video/webm" }),
    mimeType: "video/webm",
    durationMs,
  };
}
