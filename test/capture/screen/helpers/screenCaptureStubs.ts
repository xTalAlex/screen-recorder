import { vi } from "vitest";

import { createFakeMediaStream, type FakeTrack } from "./fakeScreenCapture";

/** Replaces MediaStream with a lightweight fake for capture tests. */
export function stubMediaStream() {
  const MediaStreamStub = vi.fn(function FakeMediaStream(tracks: FakeTrack[]) {
    return createFakeMediaStream(tracks ?? []);
  });
  vi.stubGlobal("MediaStream", MediaStreamStub);
  return MediaStreamStub;
}

/** Replaces AudioContext with a fake gain/limiter chain and mixer destination. */
export function stubAudioContext(
  destinationTrack: FakeTrack,
  options: { sourceError?: Error } = {},
) {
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
    stream: createFakeMediaStream([destinationTrack]),
  };
  const context = {
    createMediaStreamSource: vi.fn(() => {
      if (options.sourceError) throw options.sourceError;
      return source;
    }),
    createMediaStreamDestination: vi.fn(() => destination),
    createGain: vi.fn(() => gainNode),
    createDynamicsCompressor: vi.fn(() => limiter),
    resume: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
  const AudioContextStub = vi.fn(function FakeAudioContext() {
    return context;
  });
  vi.stubGlobal("AudioContext", AudioContextStub);
  return { context, source, gainNode, limiter, destination };
}
