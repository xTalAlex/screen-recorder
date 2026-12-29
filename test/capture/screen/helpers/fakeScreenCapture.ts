import { vi } from "vitest";

export interface FakeTrack {
  kind: "audio" | "video";
  label?: string;
  readyState: string;
  stop: ReturnType<typeof vi.fn>;
}

/** Creates a minimal fake media track with a stop spy. */
export function createFakeTrack(
  kind: FakeTrack["kind"],
  overrides: Partial<Pick<FakeTrack, "label" | "readyState">> = {},
): FakeTrack {
  return { kind, readyState: "live", ...overrides, stop: vi.fn() };
}

/** Creates a minimal fake media stream exposing tracks by kind. */
export function createFakeMediaStream(tracks: FakeTrack[] = []) {
  const list = [...tracks];
  return {
    getTracks: () => list,
    getAudioTracks: () => list.filter((track) => track.kind === "audio"),
    getVideoTracks: () => list.filter((track) => track.kind === "video"),
  };
}
