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
