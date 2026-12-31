import { vi } from "vitest";

import type { ScreenCapture } from "@src/capture/screen";

/** Mutable state shared with the fake mediabunny classes. */
export const mediabunnyState = {
  buffer: new ArrayBuffer(8) as ArrayBuffer | null,
  videoConfig: null as Record<string, unknown> | null,
  audioConfig: null as Record<string, unknown> | null,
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
  onVideoSourceCreated: undefined as (() => void) | undefined,
  audioSource: {
    close: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    errorPromise: Promise.resolve(),
  },
};

export const encoderPlanMocks = {
  getScaledVideoSize: vi.fn(),
  pickEncoderPlan: vi.fn(),
  createAudioQuality: vi.fn(() => ({})),
  createVideoQuality: vi.fn(() => ({})),
};

/** Creates a minimal screen capture stub for recording tests. */
export function createFakeCapture(): ScreenCapture {
  return {
    videoTrack: { kind: "video", readyState: "live", stop: vi.fn() } as unknown as MediaStreamTrack,
    screenStream: { getVideoTracks: () => [] },
    audioTrack: null,
    micStream: null,
    release: vi.fn(),
  } as unknown as ScreenCapture;
}

/** Resets fake mediabunny state and encoder plan responses between tests. */
export function resetWebCodecsFixture(): void {
  mediabunnyState.buffer = new ArrayBuffer(8);
  mediabunnyState.onVideoSourceCreated = undefined;
  mediabunnyState.videoConfig = null;
  mediabunnyState.audioConfig = null;
  mediabunnyState.videoSource.errorPromise = Promise.resolve();
  mediabunnyState.audioSource.errorPromise = Promise.resolve();
  mediabunnyState.videoSource.close.mockImplementation(() => {});
  mediabunnyState.audioSource.close.mockImplementation(() => {});
  mediabunnyState.output.addVideoTrack.mockImplementation(() => {});
  mediabunnyState.output.addAudioTrack.mockImplementation(() => {});
  mediabunnyState.output.start.mockResolvedValue(undefined);
  mediabunnyState.output.finalize.mockResolvedValue(undefined);
  mediabunnyState.output.getMimeType.mockResolvedValue("video/webm");
  mediabunnyState.output.cancel.mockResolvedValue(undefined);
  encoderPlanMocks.getScaledVideoSize.mockReturnValue({
    width: 1280,
    height: 720,
  });
  encoderPlanMocks.pickEncoderPlan.mockResolvedValue({
    container: "webm",
    videoCodec: "vp9",
    audioCodec: null,
  });
}

type PacketHandler = (packet: { byteLength: number }) => void;

/** Returns the encoded packet callback registered by the video source. */
export function getVideoPacketHandler(): PacketHandler {
  return mediabunnyState.videoConfig?.onEncodedPacket as PacketHandler;
}
