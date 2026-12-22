import type {
  EncodedPacket,
  MediaStreamAudioTrackSource,
  MediaStreamVideoTrackSource,
} from "mediabunny";

import type { ScreenCapture } from "../../capture";
import {
  AUDIO_ENCODING,
  type EncoderPlan,
  createAudioQuality,
  createVideoQuality,
} from "../../encoding";
import type { RecorderSettings } from "../../settings";

type Mediabunny = typeof import("mediabunny");

/** Track dimensions and recording settings used to configure sources. */
export interface SourceConfig {
  width: number;
  height: number;
  hasAudio: boolean;
  settings: RecorderSettings;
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
  const videoSource = new mediabunny.MediaStreamVideoTrackSource(
    capture.videoTrack as MediaStreamVideoTrack,
    {
      codec: plan.videoCodec,
      quality: createVideoQuality(mediabunny),
      keyFrameInterval: settings.videoKeyframeIntervalSeconds,
      transform: { width, height, fit: "fill" },
      onEncodedPacket,
    },
    { frameRate: settings.frameRateFps, timestampBase: "synced-zero" },
  );

  let audioSource: MediaStreamAudioTrackSource | null = null;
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

  return { videoSource, audioSource };
}
