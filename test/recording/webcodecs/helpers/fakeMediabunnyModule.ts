import { vi } from "vitest";

import { mediabunnyState } from "./webcodecsFixture";

export const fakeMediabunnyModule = {
  BufferTarget: vi.fn(function FakeBufferTarget() {
    return {
      get buffer() {
        return mediabunnyState.buffer;
      },
    };
  }),
  Output: vi.fn(function FakeOutput() {
    return mediabunnyState.output;
  }),
  WebMOutputFormat: vi.fn(function FakeFormat() {
    return {};
  }),
  Mp4OutputFormat: vi.fn(function FakeFormat() {
    return {};
  }),
  MediaStreamVideoTrackSource: vi.fn(function FakeVideoSource(
    _track: unknown,
    config: Record<string, unknown>,
  ) {
    mediabunnyState.videoConfig = config;
    mediabunnyState.onVideoSourceCreated?.();
    return mediabunnyState.videoSource;
  }),
  MediaStreamAudioTrackSource: vi.fn(function FakeAudioSource(
    _track: unknown,
    config: Record<string, unknown>,
  ) {
    mediabunnyState.audioConfig = config;
    return mediabunnyState.audioSource;
  }),
  Quality: vi.fn(function FakeQuality() {
    return {};
  }),
};
