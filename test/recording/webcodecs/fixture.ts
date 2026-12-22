import { vi } from "vitest";

import type { ScreenCapture } from "../../../src/capture";

/** Mutable state shared with the fake mediabunny classes. */
export const mediabunnyState = {
  buffer: new ArrayBuffer(8) as ArrayBuffer | null,
  videoConfig: null as Record<string, unknown> | null,
  output: {
    addVideoTrack: vi.fn(),
    addAudioTrack: vi.fn(),
    start: vi.fn(),
    finalize: vi.fn(),
    getMimeType: vi.fn(),
    cancel: vi.fn(),
  },
  videoSource: {
    close: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    errorPromise: Promise.resolve(),
  },
  audioSource: {
    close: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    errorPromise: Promise.resolve(),
  },
};

export const encoderPlanMocks = {
  AUDIO_ENCODING: { numberOfChannels: 1, sampleRate: 48_000 },
  getScaledVideoSize: vi.fn(),
  pickEncoderPlan: vi.fn(),
  createAudioQuality: vi.fn(() => ({})),
  createVideoQuality: vi.fn(() => ({})),
};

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
    return mediabunnyState.videoSource;
  }),
  MediaStreamAudioTrackSource: vi.fn(function FakeAudioSource() {
    return mediabunnyState.audioSource;
  }),
  Quality: vi.fn(function FakeQuality() {
    return {};
  }),
};

/** Creates a minimal screen capture stub for recording tests. */
export function createFakeCapture(): ScreenCapture {
  return {
    videoTrack: { stop: vi.fn() } as unknown as MediaStreamTrack,
    audioTrack: null,
    release: vi.fn(),
  } as unknown as ScreenCapture;
}
