import { vi } from "vitest";

/** Creates a capture stub with a single video track. */
export function createFakeCapture() {
  const tracks = [{ stop: vi.fn() }];
  return {
    tracks,
    capture: {
      videoTrack: tracks[0],
      audioTrack: null,
      release: vi.fn(),
    } as never,
  };
}
