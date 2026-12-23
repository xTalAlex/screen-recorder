import type { AudioCodec, VideoCodec } from "mediabunny";

/** Codec and container pair selected for WebCodecs recording. */
export interface EncoderPlan {
  container: "webm" | "mp4";
  videoCodec: VideoCodec;
  audioCodec: AudioCodec | null;
}
