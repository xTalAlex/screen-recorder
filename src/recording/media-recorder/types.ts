import type { ElapsedStopwatch } from "@src/clock";

/** Runtime objects required to control a MediaRecorder recording. */
export interface MediaRecorderControlsDeps {
  recorder: MediaRecorder;
  chunks: BlobPart[];
  mimeType: string;
  elapsed: ElapsedStopwatch;
  onError?: (error: Error) => void;
}
