import type {
  EncodedPacket,
  MediaStreamAudioTrackSource,
  MediaStreamVideoTrackSource,
} from "mediabunny";

import type { ScreenCapture } from "@src/capture/screen";
import {
  AUDIO_ENCODING,
  type EncoderPlan,
  createAudioQuality,
  createVideoQuality,
} from "@src/encoding";
import type { SourceConfig } from "@src/recording/webcodecs/types";
import { cleanupSafely } from "@src/support/safeRun";

type Mediabunny = typeof import("mediabunny");
type Source = { close(): void };

/** Closes any source that was created before a failure. */
function closeSources(videoSource: Source | null, audioSource: Source | null): void {
  if (videoSource !== null) cleanupSafely(() => videoSource.close());
  if (audioSource !== null) cleanupSafely(() => audioSource.close());
}

/** Creates the video source and optional audio source for an output. */
export function createRecordingSources(
  mediabunny: Mediabunny,
  capture: ScreenCapture,
  plan: EncoderPlan,
  config: SourceConfig,
  onEncodedPacket: (packet: EncodedPacket) => void,
): {
  videoSource: MediaStreamVideoTrackSource;
  audioSource: MediaStreamAudioTrackSource | null;
} {
  const { width, height, hasAudio, settings } = config;
  let videoSource: MediaStreamVideoTrackSource | null = null;
  let audioSource: MediaStreamAudioTrackSource | null = null;
  try {
    videoSource = new mediabunny.MediaStreamVideoTrackSource(
      capture.videoTrack as MediaStreamVideoTrack,
      {
        codec: plan.videoCodec,
        quality: createVideoQuality(mediabunny, settings),
        keyFrameInterval: settings.videoKeyframeIntervalSeconds,
        sizeChangeBehavior: "contain",
        transform: { width, height },
        onEncodedPacket,
      },
      { frameRate: settings.frameRateFps, timestampBase: "synced-zero" },
    );
    if (hasAudio && capture.audioTrack !== null && plan.audioCodec !== null) {
      audioSource = new mediabunny.MediaStreamAudioTrackSource(
        capture.audioTrack as MediaStreamAudioTrack,
        {
          codec: plan.audioCodec,
          quality: createAudioQuality(mediabunny, settings),
          transform: { ...AUDIO_ENCODING },
          onEncodedPacket,
        },
        { timestampBase: "synced-zero" },
      );
    }
  } catch (error) {
    closeSources(videoSource, audioSource);
    throw error;
  }
  return {
    videoSource: videoSource as MediaStreamVideoTrackSource,
    audioSource,
  };
}
