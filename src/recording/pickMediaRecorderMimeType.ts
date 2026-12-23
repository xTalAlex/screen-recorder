const MIME_TYPE_CANDIDATES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4",
];

/** Picks the best MIME type supported by MediaRecorder. */
export function pickMediaRecorderMimeType(): string | null {
  let mimeType: string | null = null;
  if (typeof MediaRecorder !== "undefined") {
    mimeType =
      MIME_TYPE_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) ??
      null;
  }
  return mimeType;
}
