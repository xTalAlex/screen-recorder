import { vi } from "vitest";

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
