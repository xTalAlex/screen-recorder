const VIDEO_ONLY_CANDIDATES = [
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
  "video/mp4;codecs=avc1.42E01E",
  "video/mp4",
];

const AUDIO_VIDEO_CANDIDATES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4",
];

/** Picks the best MIME type supported by MediaRecorder for the track layout. */
export function pickMediaRecorderMimeType(hasAudio = true): string | null {
  let mimeType: string | null = null;
  if (typeof MediaRecorder !== "undefined") {
    const candidates = hasAudio ? AUDIO_VIDEO_CANDIDATES : VIDEO_ONLY_CANDIDATES;
    mimeType = candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
  }
  return mimeType;
}
