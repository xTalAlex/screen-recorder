import type { AudioCodec, VideoCodec } from "mediabunny";

import type { RecorderSettings } from "@src/settings";
import {
  createAudioQuality,
  createVideoQuality,
  getAudioEncoding,
} from "@src/encoding/codecConfig";
import type { EncoderPlan } from "@src/encoding/types";

type Mediabunny = typeof import("mediabunny");

/** Inputs required to select codecs for one container. */
export interface ContainerPlanOptions {
  container: "webm" | "mp4";
  videoCodecs: VideoCodec[];
  audioCodecs: AudioCodec[];
  width: number;
  height: number;
  hasAudio: boolean;
  settings: RecorderSettings;
}

/** Selects the first encodable video and audio codecs for a container. */
export async function pickContainerPlan(
  mediabunny: Mediabunny,
  options: ContainerPlanOptions,
): Promise<EncoderPlan | null> {
  const { container, videoCodecs, audioCodecs, width, height, hasAudio } = options;
  const { settings } = options;
  const videoQuality = createVideoQuality(mediabunny, settings);
  const audioQuality = createAudioQuality(mediabunny, settings);
  const videoCodec = await mediabunny.getFirstEncodableVideoCodec(videoCodecs, {
    width,
    height,
    frameRate: settings.frameRateFps,
    quality: videoQuality,
  });
  let audioCodec: AudioCodec | null = null;
  if (hasAudio) {
    audioCodec = await mediabunny.getFirstEncodableAudioCodec(audioCodecs, {
      ...getAudioEncoding(settings),
      quality: audioQuality,
    });
  }
  let plan: EncoderPlan | null = null;
  if (videoCodec !== null && (!hasAudio || audioCodec !== null)) {
    plan = { container, videoCodec, audioCodec: hasAudio ? audioCodec : null };
  }
  return plan;
}
