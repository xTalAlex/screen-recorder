import { vi } from "vitest";

import type { ScreenCapture } from "../../../src/capture/screen";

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

/** Creates a minimal screen capture stub for recording tests. */
export function createFakeCapture(): ScreenCapture {
  return {
    videoTrack: { stop: vi.fn() } as unknown as MediaStreamTrack,
    audioTrack: null,
    release: vi.fn(),
  } as unknown as ScreenCapture;
}
