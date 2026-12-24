/** Creates a fake recording result with a small blob. */
export function createRecordingResult(durationMs = 12_000) {
  return {
    blob: new Blob(["video-data"], { type: "video/webm" }),
    mimeType: "video/webm;codecs=vp9,opus",
    durationMs,
  };
}
