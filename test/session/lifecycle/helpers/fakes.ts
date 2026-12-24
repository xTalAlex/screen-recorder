import { vi, type Mock } from "vitest";

import type { RecorderError } from "@src/errors";
import type { RecordingResult } from "@src/recording";

export type ElapsedMock = Mock<(ms: number) => void>;
export type StoppedMock = Mock<(result: RecordingResult) => void>;
export type ErrorMock = Mock<(error: RecorderError) => void>;

/** Creates a fake capture with controllable track-ended listeners. */
export function createFakeCapture() {
  const listeners: Record<string, Array<() => void>> = {};
  const micTrack = { enabled: true };
  const videoTrack = {
    addEventListener: vi.fn((type: string, listener: () => void) => {
      listeners[type] ??= [];
      listeners[type].push(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: () => void) => {
      listeners[type] = (listeners[type] ?? []).filter((item) => item !== listener);
    }),
  };
  return {
    capture: {
      videoTrack,
      micStream: { getAudioTracks: () => [micTrack] },
      release: vi.fn(),
    },
    micTrack,
    emitEnded: () => {
      (listeners.ended ?? []).forEach((listener) => listener());
    },
  };
}

/** Creates a fake recording result with a small blob. */
export function createRecordingResult(durationMs = 12_000) {
  return {
    blob: new Blob(["video-data"], { type: "video/webm" }),
    mimeType: "video/webm;codecs=vp9,opus",
    durationMs,
  };
}
