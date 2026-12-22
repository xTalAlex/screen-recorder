import type { AudioCodec, VideoCodec } from "mediabunny";

import { DEFAULT_RECORDER_SETTINGS, type RecorderSettings } from "./settings";

/** Codec and container pair selected for WebCodecs recording. */
export interface EncoderPlan {
  container: "webm" | "mp4";
  videoCodec: VideoCodec;
  audioCodec: AudioCodec | null;
}

type Mediabunny = typeof import("mediabunny");

/** Computes even target dimensions within the configured video bounds. */
export function getScaledVideoSize(
  videoTrack: MediaStreamTrack,
  settings: RecorderSettings = DEFAULT_RECORDER_SETTINGS,
): {
  width: number;
  height: number;
} {
  const videoSettings = videoTrack.getSettings();
  const sourceWidth = videoSettings.width ?? settings.maxVideoWidth;
  const sourceHeight = videoSettings.height ?? settings.maxVideoHeight;
  const scale = Math.min(
    1,
    settings.maxVideoWidth / sourceWidth,
    settings.maxVideoHeight / sourceHeight,
  );
  return {
    width: Math.max(2, Math.round((sourceWidth * scale) / 2) * 2),
    height: Math.max(2, Math.round((sourceHeight * scale) / 2) * 2),
  };
}

/** Picks the best supported WebCodecs container and codec pair. */
export async function pickEncoderPlan(
  mediabunny: Mediabunny,
  width: number,
  height: number,
  hasAudio: boolean,
  settings: RecorderSettings = DEFAULT_RECORDER_SETTINGS,
): Promise<EncoderPlan | null> {
  const videoQuality = new mediabunny.Quality({
    quality: "high",
    bitrateMode: "variable",
  });
  const audioQuality = new mediabunny.Quality({
    bitrate: settings.audioBitrateBps,
  });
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
      numberOfChannels: 1,
      sampleRate: 48000,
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
        numberOfChannels: 1,
        sampleRate: 48000,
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
