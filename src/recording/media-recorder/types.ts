import type { ElapsedStopwatch } from "../../clock";

/** Runtime objects required to control a MediaRecorder recording. */
export interface MediaRecorderControlsDeps {
  recorder: MediaRecorder;
  stream: MediaStream;
  chunks: BlobPart[];
  mimeType: string;
  elapsed: ElapsedStopwatch;
}
