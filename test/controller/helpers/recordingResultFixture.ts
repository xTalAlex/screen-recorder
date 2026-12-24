import type { RecordingResult } from "@src/recording/types";

/** Creates a recording result fixture. */
export function createRecordingResult(durationMs = 4_000): RecordingResult {
  return {
    blob: new Blob(["video"], { type: "video/webm" }),
    mimeType: "video/webm",
    durationMs,
  };
}
