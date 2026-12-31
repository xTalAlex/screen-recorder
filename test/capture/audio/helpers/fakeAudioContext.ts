import { vi } from "vitest";

export interface FakeAudioContextOptions {
  destinationTracks?: unknown[];
  sourceError?: Error;
}

/** Stubs MediaStream with a minimal track list. */
export function installFakeMediaStream() {
  vi.stubGlobal(
    "MediaStream",
    vi.fn(function FakeMediaStream(list: MediaStreamTrack[]) {
      return { getTracks: () => list };
    }),
  );
}

/** Installs a fake AudioContext exposing gain and limiter nodes for assertions. */
export function installFakeAudioContext(options: FakeAudioContextOptions = {}) {
  const close = vi.fn().mockResolvedValue(undefined);
  const source = { connect: vi.fn(), disconnect: vi.fn() };
  const gainNode = { gain: { value: 1 }, connect: vi.fn() };
  const limiter = {
    threshold: { value: 0 },
    knee: { value: 0 },
    ratio: { value: 0 },
    attack: { value: 0 },
    release: { value: 0 },
    connect: vi.fn(),
  };
  const destination = {
    channelCount: 2,
    stream: { getAudioTracks: () => options.destinationTracks ?? [] },
  };
  const context = {
    createMediaStreamDestination: vi.fn(() => destination),
    createMediaStreamSource: vi.fn(() => {
      if (options.sourceError) throw options.sourceError;
      return source;
    }),
    createGain: vi.fn(() => gainNode),
    createDynamicsCompressor: vi.fn(() => limiter),
    close,
  };
  const AudioContextStub = vi.fn(function FakeAudioContext() {
    return context;
  });
  vi.stubGlobal("AudioContext", AudioContextStub);
  return { context, close, source, gainNode, limiter, destination, AudioContextStub };
}
