import type { AudioCodec, VideoCodec } from "mediabunny";

import { DEFAULT_RECORDER_SETTINGS, type RecorderSettings } from "../settings";
import {
  AUDIO_ENCODING,
  createAudioQuality,
  createVideoQuality,
} from "./codecConfig";

/** Codec and container pair selected for WebCodecs recording. */
export interface EncoderPlan {
  container: "webm" | "mp4";
  videoCodec: VideoCodec;
  audioCodec: AudioCodec | null;
}

type Mediabunny = typeof import("mediabunny");

/** Picks the best supported WebCodecs container and codec pair. */
export async function pickEncoderPlan(
  mediabunny: Mediabunny,
  width: number,
  height: number,
  hasAudio: boolean,
  settings: RecorderSettings = DEFAULT_RECORDER_SETTINGS,
): Promise<EncoderPlan | null> {
  const videoQuality = createVideoQuality(mediabunny);
  const audioQuality = createAudioQuality(mediabunny, settings);
  const webmVideo = await mediabunny.getFirstEncodableVideoCodec(
    ["vp9", "vp8"],
    {
      width,
      height,
      frameRate: settings.frameRateFps,
      quality: videoQuality,
    },
  );
  let webmAudio: AudioCodec | null = null;
  if (hasAudio) {
    webmAudio = await mediabunny.getFirstEncodableAudioCodec(["opus"], {
      ...AUDIO_ENCODING,
      quality: audioQuality,
    });
  }

  let plan: EncoderPlan | null = null;
  if (webmVideo !== null && (!hasAudio || webmAudio !== null)) {
    plan = {
      container: "webm",
      videoCodec: webmVideo,
      audioCodec: hasAudio ? webmAudio : null,
    };
  } else {
    const mp4Video = await mediabunny.getFirstEncodableVideoCodec(["avc"], {
      width,
      height,
      frameRate: settings.frameRateFps,
      quality: videoQuality,
    });
    let mp4Audio: AudioCodec | null = null;
    if (hasAudio) {
      mp4Audio = await mediabunny.getFirstEncodableAudioCodec(["aac"], {
        ...AUDIO_ENCODING,
        quality: audioQuality,
      });
    }

    if (mp4Video !== null && (!hasAudio || mp4Audio !== null)) {
      plan = {
        container: "mp4",
        videoCodec: mp4Video,
        audioCodec: hasAudio ? mp4Audio : null,
      };
    }
  }

  return plan;
}
