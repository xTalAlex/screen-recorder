import { vi } from "vitest";

export interface FakeTrack {
  kind: "audio" | "video";
  stop: ReturnType<typeof vi.fn>;
}

export function createFakeTrack(kind: FakeTrack["kind"]): FakeTrack {
  return { kind, stop: vi.fn() };
}

export function createFakeMediaStream(tracks: FakeTrack[] = []) {
  const list = [...tracks];
  return {
    getTracks: () => list,
    getAudioTracks: () => list.filter((track) => track.kind === "audio"),
    getVideoTracks: () => list.filter((track) => track.kind === "video"),
  };
}

/** Replaces MediaStream with a lightweight fake for capture tests. */
export function stubMediaStream() {
  const MediaStreamStub = vi.fn(function FakeMediaStream(tracks: FakeTrack[]) {
    return createFakeMediaStream(tracks ?? []);
  });
  vi.stubGlobal("MediaStream", MediaStreamStub);
  return MediaStreamStub;
}

/** Replaces AudioContext with a fake mixer destination and source. */
export function stubAudioContext(destinationTrack: FakeTrack) {
  const source = { connect: vi.fn() };
  const destination = {
    stream: createFakeMediaStream([destinationTrack]),
  };
  const context = {
    createMediaStreamSource: vi.fn(() => source),
    createMediaStreamDestination: vi.fn(() => destination),
    resume: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
  const AudioContextStub = vi.fn(function FakeAudioContext() {
    return context;
  });
  vi.stubGlobal("AudioContext", AudioContextStub);
  return { context, source, destination };
}
